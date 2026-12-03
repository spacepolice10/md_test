import type { TimeSlot } from '../api/apis'
import type { TimelinePeriod } from './timelineCollision'
import { DAY_END, DAY_START, SLOT_MINUTES, toMinutes } from './timelineTime'

type TimelineEntry =
  | { kind: 'appointment'; slot: TimeSlot; limit: number }
  | { kind: 'booking'; visible: TimelinePeriod; booking: TimelinePeriod }

export function buildTimelineEntries(
  slots: readonly TimeSlot[],
  earliest: number,
) {
  const sorted = slots.toSorted(
    (a, b) => toMinutes(a.starts) - toMinutes(b.starts),
  )
  const entries: TimelineEntry[] = []
  let pastLabelPeriod: TimelinePeriod | undefined

  function addGap(start: number, end: number) {
    const pastEnd = Math.min(end, earliest)
    if (
      pastEnd - start >
      (pastLabelPeriod ? pastLabelPeriod.end - pastLabelPeriod.start : 0)
    ) {
      pastLabelPeriod = { start, end: pastEnd }
    }

    let visibleStart = Math.max(start, earliest)
    if (end - visibleStart < SLOT_MINUTES) return

    // Split the hit areas at row boundaries. Their 30-minute bookings can span rows.
    while (visibleStart < end) {
      const nextRow =
        visibleStart +
        SLOT_MINUTES -
        ((visibleStart - DAY_START) % SLOT_MINUTES)
      const visibleEnd = Math.min(nextRow, end)
      const bookingStart = Math.min(visibleStart, end - SLOT_MINUTES)
      entries.push({
        kind: 'booking',
        visible: { start: visibleStart, end: visibleEnd },
        booking: { start: bookingStart, end: bookingStart + SLOT_MINUTES },
      })
      visibleStart = visibleEnd
    }
  }

  let cursor = DAY_START
  for (const [index, slot] of sorted.entries()) {
    addGap(cursor, toMinutes(slot.starts))
    const next = sorted[index + 1]
    entries.push({
      kind: 'appointment',
      slot,
      limit: next ? toMinutes(next.starts) : DAY_END,
    })
    cursor = Math.max(cursor, toMinutes(slot.ends))
  }
  addGap(cursor, DAY_END)
  return { entries, pastLabelPeriod }
}
