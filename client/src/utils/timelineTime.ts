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
  const period = bookingPeriod({ start, end })
  return { starts: toTime(period.start), ends: toTime(period.end) }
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

/** Subtract occupied periods, retaining every free fragment inside a timeline row. */
export function freePeriods(
  start: number,
  end: number,
  occupied: { start: number; end: number }[],
) {
  const free: { start: number; end: number }[] = []
  let cursor = start
  for (const period of [...occupied].sort((a, b) => a.start - b.start)) {
    if (period.end <= cursor) continue
    if (period.start >= end) break
    if (period.start > cursor) free.push({ start: cursor, end: period.start })
    cursor = Math.min(end, Math.max(cursor, period.end))
    if (cursor === end) break
  }
  if (cursor < end) free.push({ start: cursor, end })
  return free
}

/** Prefer a free interval containing the clicked fragment; always prefill at least 30 minutes. */
export function bookingPeriod(
  period: { start: number; end: number },
  occupied: { start: number; end: number }[] = [],
) {
  const duration = Math.max(SLOT_MINUTES, period.end - period.start)
  const gap = freePeriods(DAY_START, DAY_END, occupied).find(
    (free) => free.start <= period.start && free.end >= period.end,
  )
  const limit = gap && gap.end - gap.start >= duration ? gap.end : DAY_END
  const start = Math.max(DAY_START, Math.min(period.start, limit - duration))
  return { start, end: start + duration }
}
