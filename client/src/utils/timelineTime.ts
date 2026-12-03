import { formatDate } from './calendarDateHelpers'

export const DAY_START = 9 * 60
export const DAY_END = 18 * 60
export const SLOT_MINUTES = 30

export function toMinutes(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export function toTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

/** Only accept complete, valid working-hour periods from a direct URL. */
export function parseTimelinePeriod(
  starts: string | null,
  ends: string | null,
) {
  if (
    !starts ||
    !ends ||
    !/^\d{2}:[0-5]\d$/.test(starts) ||
    !/^\d{2}:[0-5]\d$/.test(ends)
  )
    return {}
  const start = toMinutes(starts)
  const end = toMinutes(ends)
  if (start < DAY_START || end > DAY_END || end <= start || end - start > 120)
    return {}
  const duration = Math.max(SLOT_MINUTES, end - start)
  const bookingStart = Math.min(start, DAY_END - duration)
  return { starts: toTime(bookingStart), ends: toTime(bookingStart + duration) }
}

export function resizeEnd(start: number, proposedEnd: number, limit: number) {
  const duration =
    Math.round((proposedEnd - start) / SLOT_MINUTES) * SLOT_MINUTES
  return (
    start +
    Math.max(
      SLOT_MINUTES,
      Math.min(
        duration,
        Math.floor((limit - start) / SLOT_MINUTES) * SLOT_MINUTES,
        120,
      ),
    )
  )
}

/** API times use UTC. Round up so the prefilled minute is not already in the past. */
export function earliestBookingMinute(date: string, now: Date) {
  const today = formatDate(now)
  if (date < today) return DAY_END
  if (date > today) return DAY_START
  const minute = Math.ceil(
    (now.getTime() - Date.parse(`${today}T00:00:00Z`)) / 60_000,
  )
  return Math.max(DAY_START, Math.min(DAY_END, minute))
}
