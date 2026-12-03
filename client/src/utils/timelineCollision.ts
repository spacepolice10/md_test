import type { TimeSlot } from '../api/apis'
import { DAY_END, DAY_START, SLOT_MINUTES, toMinutes } from './timelineTime'

export interface TimelinePeriod {
  start: number
  end: number
}

export function periodsOverlap(a: TimelinePeriod, b: TimelinePeriod) {
  return a.start < b.end && a.end > b.start
}

/** Touching edges are allowed. The booking being moved does not collide with itself. */
export function placementError(
  slot: TimeSlot,
  period: TimelinePeriod,
  slots: readonly TimeSlot[],
  earliestStart = DAY_START,
): string | null {
  if (
    !Number.isFinite(period.start) ||
    !Number.isFinite(period.end) ||
    period.start < DAY_START ||
    period.end > DAY_END ||
    period.end <= period.start
  )
    return 'Keep the appointment within 09:00–18:00.'

  if (period.start < earliestStart)
    return 'Appointments cannot start in the past.'

  if (
    period.end - period.start !==
    toMinutes(slot.ends) - toMinutes(slot.starts)
  ) {
    return 'Moving an appointment must preserve its duration.'
  }

  if (
    slots.some(
      (other) =>
        other.id !== slot.id &&
        other.date === slot.date &&
        periodsOverlap(period, {
          start: toMinutes(other.starts),
          end: toMinutes(other.ends),
        }),
    )
  )
    return 'This time overlaps another appointment.'

  return null
}

/** Keep the grab point under the pointer and snap the start to the half-hour grid. */
export function placementAtPointer(
  pointerY: number,
  timelineTop: number,
  timelineHeight: number,
  grabOffset: number,
  duration: number,
): TimelinePeriod {
  const minute =
    DAY_START +
    ((pointerY - timelineTop) / timelineHeight) * (DAY_END - DAY_START)
  const start =
    DAY_START +
    Math.round((minute - grabOffset - DAY_START) / SLOT_MINUTES) * SLOT_MINUTES
  return { start, end: start + duration }
}
