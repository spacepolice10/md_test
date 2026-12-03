import { useCalendar } from './CalendarContext'
import { Link, useSearchParams } from 'react-router'
import { useGetTimeSlots } from './hooks/useGetTimeSlots'
import { formatDate } from './utils/calendarDateHelpers'

export default function Tomorrow() {
  const [searchParams] = useSearchParams()
  const { now } = useCalendar()
  const nextDay = new Date(now)
  nextDay.setUTCDate(nextDay.getUTCDate() + 1)
  const tomorrow = formatDate(nextDay)
  const { data: slots, isError } = useGetTimeSlots({ date: tomorrow })
  if (searchParams.get('date') === tomorrow) return null

  const label =
    slots && !isError
      ? `You have ${slots.length} ${slots.length === 1 ? 'booking' : 'bookings'} for tomorrow`
      : 'View tomorrow'

  const next = new URLSearchParams(searchParams)
  next.set('date', tomorrow)

  return (
    <Link
      to={{ pathname: '.', search: `?${next}` }}
      className="sticky inset-bs-4 mbs-6 flex min-w-11 cursor-pointer items-center justify-center self-start px-2 py-2 text-xs text-gray-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-100 active:text-blue-800 pointer-fine:hover:bg-blue-50 pointer-fine:hover:text-blue-700"
      title={
        isError
          ? 'Could not load bookings. View tomorrow’s schedule.'
          : undefined
      }
    >
      <span
        className="underline decoration-wavy underline-offset-4 [writing-mode:vertical-rl]"
        aria-live="polite"
      >
        {label}
      </span>
    </Link>
  )
}
