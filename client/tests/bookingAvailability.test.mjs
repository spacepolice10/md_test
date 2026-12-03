import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { loadTypeScript } from './helpers/loadTypeScript.mjs'

const { earliestBookingMinute } = await loadTypeScript(
  new URL('../src/utils/timelineTime.ts', import.meta.url),
)
const { buildTimelineEntries } = await loadTypeScript(
  new URL('../src/utils/timelineEntries.ts', import.meta.url),
)
const { placementError } = await loadTypeScript(
  new URL('../src/utils/timelineCollision.ts', import.meta.url),
)
const { default: TimelineSchedule } = await loadTypeScript(
  new URL('../src/TimelineSchedule.tsx', import.meta.url),
)
const now = new Date('2026-12-04T10:15:45Z')
const date = '2026-12-04'

function bookingsFor(day, instant, slots = []) {
  return buildTimelineEntries(
    slots,
    earliestBookingMinute(day, instant),
  ).entries.filter((entry) => entry.kind === 'booking')
}

test('past days, elapsed rows and closing time cannot be booked', () => {
  assert.deepEqual(bookingsFor('2026-12-03', now), [])
  assert.deepEqual(bookingsFor(date, new Date('2026-12-04T18:00:00Z')), [])
  assert.ok(bookingsFor(date, now).every((entry) => entry.visible.start >= 616))
})

test('a partially elapsed row prefills the next current UTC minute with 30 minutes', () => {
  assert.deepEqual(bookingsFor(date, now)[0], {
    kind: 'booking',
    visible: { start: 616, end: 630 },
    booking: { start: 616, end: 646 },
  })
  assert.equal(
    earliestBookingMinute(date, new Date('2026-12-04T10:15:00Z')),
    615,
  )
  assert.equal(
    earliestBookingMinute(date, new Date('2026-12-04T10:15:00.001Z')),
    616,
  )
})

test('gaps shorter than 30 minutes before an appointment or closing have no booking link', () => {
  const slots = [{ starts: '10:30', ends: '11:00' }]
  assert.equal(bookingsFor(date, now, slots)[0].visible.start, 660)
  assert.deepEqual(bookingsFor(date, new Date('2026-12-04T17:40:00Z')), [])
})

test('future dates and untouched rows keep their original starts', () => {
  assert.deepEqual(bookingsFor('2026-12-05', now)[0].booking, {
    start: 540,
    end: 570,
  })
  assert.deepEqual(
    bookingsFor(date, now).find((entry) => entry.visible.start === 660).booking,
    { start: 660, end: 690 },
  )
})

test('off-grid gaps share valid prefills across rows and retain chronological focus order', () => {
  const before = { starts: '09:00', ends: '09:45' }
  const after = { starts: '10:25', ends: '18:00' }
  const slots = Object.freeze([after, before])
  assert.deepEqual(buildTimelineEntries(slots, 540).entries, [
    { kind: 'appointment', slot: before, limit: 625 },
    {
      kind: 'booking',
      visible: { start: 585, end: 600 },
      booking: { start: 585, end: 615 },
    },
    {
      kind: 'booking',
      visible: { start: 600, end: 625 },
      booking: { start: 595, end: 625 },
    },
    { kind: 'appointment', slot: after, limit: 1080 },
  ])
  assert.deepEqual(buildTimelineEntries(slots, 610).pastLabelPeriod, {
    start: 585,
    end: 610,
  })
})

test('UTC day boundaries are independent of the browser timezone', () => {
  const nearMidnight = new Date('2026-12-05T00:05:20+07:00')
  assert.equal(earliestBookingMinute('2026-12-04', nearMidnight), 1026)
  assert.equal(earliestBookingMinute('2026-12-05', nearMidnight), 540)
})

test('drag collision validation rejects moves into elapsed time', () => {
  const slot = { id: 1, date, starts: '12:00', ends: '13:00' }
  assert.match(
    placementError(
      slot,
      { start: 600, end: 660 },
      [],
      earliestBookingMinute(date, now),
    ),
    /past/,
  )
})

test('elapsed rows share one non-interactive Past area while the current row stays bookable', (t) => {
  const client = new QueryClient()
  client.setQueryData(['time-slots', { date }], [])
  t.after(() => client.clear())
  const html = renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(
        MemoryRouter,
        { initialEntries: ['/calendar/timeline'] },
        createElement(TimelineSchedule, { date, now }),
      ),
    ),
  )
  const controls = [...html.matchAll(/<(a|button)\b([^>]*)>/g)]
  assert.equal((html.match(/>Past<\/span>/g) ?? []).length, 1)
  assert.doesNotMatch(html, /Unavailable|cursor-not-allowed/)
  assert.equal(
    controls.some(([, , attrs]) => attrs.includes('Create appointment, 09:00')),
    false,
  )
  assert.equal(
    controls.some(([tag]) => tag === 'button'),
    false,
  )
  const current = controls.find(([, , attrs]) =>
    attrs.includes('Create appointment, 10:16 to 10:46'),
  )
  assert.equal(current[1], 'a')
  assert.match(current[2], /starts=10%3A16/)
  assert.match(current[2], /ends=10%3A46/)
})
