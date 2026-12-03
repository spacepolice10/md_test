import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { loadTypeScript } from './helpers/loadTypeScript.mjs'

const { parseTimeSlotForm } = await loadTypeScript(
  new URL('../src/utils/timeSlotFormHelpers.ts', import.meta.url),
)
const { default: TimeSlotForm } = await loadTypeScript(
  new URL('../src/TimeSlotForm.tsx', import.meta.url),
)
const { default: CreateTimeSlotForm } = await loadTypeScript(
  new URL('../src/CreateTimeSlotForm.tsx', import.meta.url),
)
const { default: EditTimeSlotForm } = await loadTypeScript(
  new URL('../src/EditTimeSlotForm.tsx', import.meta.url),
)
const values = { date: '2026-12-04', starts: '09:00', ends: '09:30' }

const { CalendarContext } = await loadTypeScript(
  new URL('../src/CalendarContext.ts', import.meta.url),
)

function renderForm(element) {
  const now = new Date('2026-12-05T00:05:00+07:00')
  return renderToStaticMarkup(
    createElement(
      CalendarContext,
      {
        value: { now, selectedDate: now, date: values.date },
      },
      element,
    ),
  )
}

function formData(overrides = {}) {
  const data = new FormData()
  for (const [name, value] of Object.entries({ ...values, ...overrides }))
    data.set(name, value)
  return data
}

test('form parsing trims names and accepts duration boundaries', () => {
  const result = parseTimeSlotForm(formData({ name: '  Planning  ' }))
  assert.deepEqual(result.params, { ...values, name: 'Planning' })
  assert.deepEqual(result.errors, [])
  assert.equal(parseTimeSlotForm(formData()).params.name, null)
  assert.deepEqual(parseTimeSlotForm(formData({ ends: '11:00' })).errors, [])
})

test('form parsing rejects invalid, reversed, short and long durations', () => {
  for (const ends of ['09:29', '11:01', '08:00', 'invalid']) {
    const { errors } = parseTimeSlotForm(formData({ ends }))
    assert.equal(errors.length, 1)
    assert.equal(errors[0].field, 'ends')
  }
})

test('shared form keeps Cancel available while pending and owns no submit or delete action', () => {
  const html = renderForm(
    createElement(TimeSlotForm, {
      title: 'Test appointment',
      values,
      isPending: true,
      error: null,
      validationErrors: [],
      clientErrors: [],
      onSubmit() {},
      onClose() {},
    }),
  )
  const cancel = html.match(/<button[^>]*>Cancel<\/button>/)?.[0]
  assert.ok(cancel)
  const dateInput = html.match(/<input[^>]*type="date"[^>]*>/)?.[0]
  assert.match(dateInput, /min="2026-12-04"/)
  assert.match(html, /closedby="any"/)
  assert.doesNotMatch(cancel, /\sdisabled(?:=|\s|>)/)
  assert.doesNotMatch(html, /type="submit"|>Delete</)
})

test('create and edit forms supply their own consistent actions', () => {
  const client = new QueryClient()
  const render = (type, props) =>
    renderForm(
      createElement(
        QueryClientProvider,
        { client },
        createElement(type, props),
      ),
    )
  const create = render(CreateTimeSlotForm, { ...values, onClose() {} })
  const edit = render(EditTimeSlotForm, {
    slot: { ...values, id: 7, name: 'Planning', duration: 1800 },
    onClose() {},
  })
  assert.match(create, /type="submit"/)
  assert.match(create, />Create appointment<\/button>/)
  assert.doesNotMatch(create, />Delete<\/button>/)
  assert.match(edit, /type="submit"/)
  assert.match(edit, />Save<\/button>/)
  assert.match(edit, />Delete<\/button>/)
  for (const html of [create, edit]) assert.match(html, />Cancel<\/button>/)
  client.clear()
})
