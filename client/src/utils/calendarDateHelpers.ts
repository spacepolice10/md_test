export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const monthFormat = new Intl.DateTimeFormat('en', {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
})

export const dateFormat = new Intl.DateTimeFormat('en', {
  dateStyle: 'full',
  timeZone: 'UTC',
})

export function formatDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

export function parseDate(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null

  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && formatDate(date) === value
    ? date
    : null
}
