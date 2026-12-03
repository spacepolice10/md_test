import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { transformWithOxc } from 'vite'

const path = new URL('../src/api/apis.ts', import.meta.url)
const { code } = await transformWithOxc(await readFile(path, 'utf8'), path.href)
const { BASE_URL, createApi, createTimeSlotsApi, TimeSlotsApiError } =
  await import(
    `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
  )

const slot = {
  id: 7,
  date: '2026-12-04',
  starts: '09:00:00',
  ends: '09:30:00',
  name: 'Planning',
  duration: 1800,
}

test('default base URL keeps the resource path and filters explicit', async (t) => {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push({ url, ...init })
    return Response.json([slot])
  })
  const api = createTimeSlotsApi()
  assert.equal(BASE_URL, '')
  assert.deepEqual(await api.list(), [slot])
  await api.list({ date: slot.date })
  assert.deepEqual(
    requests.map(({ url }) => url),
    ['/time_slots', '/time_slots?date=2026-12-04'],
  )
  assert.equal(requests[0].method, 'GET')
  assert.equal(requests[0].headers.get('Accept'), 'application/json')
  assert.equal(requests[0].headers.has('Content-Type'), false)
})

test('all time-slot methods declare their paths and preserve bodies and cancellation', async (t) => {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push({ url, ...init })
    return init.method === 'DELETE'
      ? new Response(null, { status: 204 })
      : Response.json(slot)
  })
  const api = createTimeSlotsApi('https://example.test/api///')
  const { signal } = new AbortController()
  const input = {
    date: slot.date,
    starts: '09:00',
    ends: '09:30',
    name: slot.name,
  }
  assert.deepEqual(await api.get(7, { signal }), slot)
  assert.deepEqual(await api.create(input, { signal }), slot)
  assert.deepEqual(
    await api.update(7, { starts: '10:00', ends: '10:30' }, { signal }),
    slot,
  )
  assert.equal(await api.delete(7, { signal }), undefined)
  assert.deepEqual(
    requests.map(({ url, method }) => [url, method]),
    [
      ['https://example.test/api/time_slots/7', 'GET'],
      ['https://example.test/api/time_slots', 'POST'],
      ['https://example.test/api/time_slots/7', 'PATCH'],
      ['https://example.test/api/time_slots/7', 'DELETE'],
    ],
  )
  assert.deepEqual(JSON.parse(requests[1].body), { time_slot: input })
  assert.deepEqual(JSON.parse(requests[2].body), {
    time_slot: { starts: '10:00', ends: '10:30' },
  })
  for (const request of requests) assert.equal(request.signal, signal)
  for (const request of requests.slice(1, 3)) {
    assert.equal(request.headers.get('Content-Type'), 'application/json')
  }
})

test('common builder supports other resource paths and caller headers', async (t) => {
  let request
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    request = { url, ...init }
    return Response.json({ ready: true })
  })
  const api = createApi('/api/')
  assert.deepEqual(
    await api('/health', {
      method: 'GET',
      headers: {
        Accept: 'application/problem+json',
        'X-Request-ID': 'test-request',
      },
    }),
    { ready: true },
  )
  assert.equal(request.url, '/api/health')
  assert.equal(request.headers.get('Accept'), 'application/problem+json')
  assert.equal(request.headers.get('X-Request-ID'), 'test-request')
})

test('structured validation errors and non-JSON server failures keep their status', async (t) => {
  const errors = [
    { field: 'base', code: 'overlap', message: 'Time slot overlaps' },
  ]
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ errors }, { status: 409 }),
  )
  await assert.rejects(createTimeSlotsApi().get(7), (error) => {
    assert.ok(error instanceof TimeSlotsApiError)
    assert.equal(error.status, 409)
    assert.deepEqual(error.errors, errors)
    return true
  })
  fetch.mock.mockImplementation(
    async () => new Response('<h1>Unavailable</h1>', { status: 503 }),
  )
  await assert.rejects(createTimeSlotsApi().get(7), (error) => {
    assert.ok(error instanceof TimeSlotsApiError)
    assert.equal(error.status, 503)
    assert.deepEqual(error.errors, [])
    return true
  })
})

test('network and abort errors pass through unchanged', async (t) => {
  const failure = new DOMException('Aborted', 'AbortError')
  t.mock.method(globalThis, 'fetch', async () => {
    throw failure
  })
  await assert.rejects(
    createTimeSlotsApi().get(7),
    (error) => error === failure,
  )
})
