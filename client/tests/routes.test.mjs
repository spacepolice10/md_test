import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { loadTypeScript } from './helpers/loadTypeScript.mjs'

const { createRoutes } = await loadTypeScript(
  new URL('../src/routes.tsx', import.meta.url),
)

async function open(t, path) {
  const client = new QueryClient()
  const router = createMemoryRouter(createRoutes(client), {
    initialEntries: [path],
  })
  t.after(() => {
    router.dispose()
    client.clear()
  })
  await new Promise((resolve) => {
    let unsubscribe = () => {}
    const ready = () => {
      if (
        router.state.initialized &&
        router.state.navigation.state === 'idle'
      ) {
        unsubscribe()
        resolve()
      }
    }
    unsubscribe = router.subscribe(ready)
    ready()
  })
  return router.state
}

for (const [view, page] of [
  ['timeline', 'TimelineSchedulePage'],
  ['list', 'ListSchedulePage'],
]) {
  test(`${view} has its own page route`, async (t) => {
    const state = await open(t, `/calendar/${view}?date=2026-12-04`)
    assert.equal(state.errors, null)
    assert.equal(state.matches.at(-1).route.element.type.name, page)
  })

  test(`${view} create links use a dedicated dialog and preserve prefilled times`, async (t) => {
    const state = await open(
      t,
      `/calendar/${view}/create?date=2026-12-04&starts=10:00&ends=11:00`,
    )
    const route = state.matches.at(-1).route
    assert.equal(state.errors, null)
    assert.equal(route.element.type.name, 'CreateTimeSlotDialog')
    assert.deepEqual(state.loaderData[route.id], {
      date: '2026-12-04',
      starts: '10:00',
      ends: '11:00',
    })
  })

  test(`${view} edit links load the booking into a dedicated dialog`, async (t) => {
    const slot = {
      id: 7,
      date: '2026-12-04',
      starts: '10:00:00',
      ends: '11:00:00',
      name: 'Planning',
      duration: 3600,
    }
    t.mock.method(globalThis, 'fetch', async (url, init) => {
      assert.equal(url, '/time_slots/7')
      assert.equal(init.method, 'GET')
      return Response.json(slot)
    })
    const state = await open(t, `/calendar/${view}/edit?date=2026-12-04&id=7`)
    const route = state.matches.at(-1).route
    assert.equal(state.errors, null)
    assert.equal(route.element.type.name, 'EditTimeSlotDialog')
    assert.deepEqual(state.loaderData[route.id], { slot })
  })
}

test('root and calendar entry routes render the default timeline without redirecting', async (t) => {
  for (const path of ['/', '/calendar']) {
    const state = await open(t, `${path}?date=2026-12-04`)
    assert.equal(state.location.pathname, path)
    assert.equal(state.location.search, '?date=2026-12-04')
    assert.equal(state.errors, null)
    assert.equal(state.matches.at(-2).route.element.type.name, 'Calendar')
    assert.equal(
      state.matches.at(-1).route.element.type.name,
      'TimelineSchedulePage',
    )
  }
})

test('direct create links render their dialog with loader data without redirecting', async (t) => {
  const state = await open(t, '/calendar/create?view=list&date=2026-12-04')
  assert.equal(state.location.pathname, '/calendar/create')
  assert.equal(state.location.search, '?view=list&date=2026-12-04')
  const route = state.matches.at(-1).route
  assert.equal(route.element.type.name, 'CreateTimeSlotDialog')
  assert.equal(state.loaderData[route.id].date, '2026-12-04')
  assert.equal(state.errors, null)
})

test('direct edit links render their dialog and load the booking without redirecting', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ id: 7 }))
  const state = await open(t, '/calendar/edit?view=list&date=2026-12-04&id=7')
  assert.equal(state.location.pathname, '/calendar/edit')
  assert.equal(state.location.search, '?view=list&date=2026-12-04&id=7')
  const route = state.matches.at(-1).route
  assert.equal(route.element.type.name, 'EditTimeSlotDialog')
  assert.equal(state.loaderData[route.id].slot.id, 7)
  assert.equal(state.errors, null)
})

test('invalid booking IDs use the dialog error boundary without fetching', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('Unexpected fetch')
  })
  const state = await open(t, '/calendar/list/edit?id=invalid')
  assert.match(Object.values(state.errors)[0].message, /valid appointment ID/)
  assert.equal(
    state.matches.at(-1).route.errorElement.type.name,
    'TimeSlotDialogError',
  )
  assert.equal(fetch.mock.callCount(), 0)
})

test('the schedule, selected day and tomorrow link agree at local midnight', (t) => {
  const now = new Date('2027-01-01T00:05:00+07:00')
  t.mock.timers.enable({ apis: ['Date'], now: now.getTime() })
  const client = new QueryClient()
  const router = createMemoryRouter(createRoutes(client), {
    initialEntries: ['/calendar/timeline'],
  })
  t.after(() => {
    router.dispose()
    client.clear()
  })
  client.setQueryData(['time-slots', { date: '2026-12-31' }], [])
  const html = renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(RouterProvider, { router }),
    ),
  )
  assert.match(html, />Thursday, December 31, 2026<\/span>/)
  const today = html.match(
    /<button[^>]*aria-current="date"[^>]*>31<\/button>/,
  )?.[0]
  assert.ok(today)
  assert.match(today, /aria-pressed="true"/)
  assert.doesNotMatch(today, /disabled=""/)
  assert.match(html, /href="\/calendar\/timeline\?date=2027-01-01"/)
  assert.match(html, /Create appointment, 17:05 to 17:35/)
})
