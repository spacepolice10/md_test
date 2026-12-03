import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useGetTimeSlots } from './hooks/useGetTimeSlots'
import { formatDate } from './utils/calendarDate'

export default function Tomorrow() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [tomorrow] = useState(() => {
    const date = new Date()
    date.setDate(date.getDate() + 1)
    return formatDate(date)
  })
  const { data: slots, isError } = useGetTimeSlots({ date: tomorrow })
  if (searchParams.get('date') === tomorrow) return null

  const label =
    slots && !isError
      ? `You have ${slots.length} ${slots.length === 1 ? 'booking' : 'bookings'} for tomorrow`
      : 'View tomorrow'

  return (
    <button
      type="button"
      className="sticky inset-bs-4 mbs-6 flex min-w-11 cursor-pointer items-center justify-center self-start px-2 py-2 text-xs text-gray-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-100 active:text-blue-800 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-blue-50 [@media(hover:hover)_and_(pointer:fine)]:hover:text-blue-700"
      title={
        isError
          ? 'Could not load bookings. View tomorrow’s schedule.'
          : undefined
      }
      onClick={() => {
        setSearchParams((previous) => {
          const next = new URLSearchParams(previous)
          next.set('date', tomorrow)
          return next
        })
      }}
    >
      <span
        className="underline decoration-wavy underline-offset-4 [writing-mode:vertical-rl]"
        aria-live="polite"
      >
        {label}
      </span>
    </button>
  )
}
