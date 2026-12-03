import { Link } from 'react-router'
import type { SlotDate } from './api/time-slots'
import { useGetTimeSlots } from './hooks/useGetTimeSlots'
import TimeSlot from './TimeSlot'

interface ScheduleProps {
  date: SlotDate
}

export default function Schedule({ date }: ScheduleProps) {
  const { data: slots, isPending, isError, error } = useGetTimeSlots({ date })

  return (
    <section
      className="[margin-block-start:1.5rem] flex flex-col gap-3"
      aria-labelledby="schedule-title"
      aria-busy={isPending}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="schedule-title" className="text-lg font-semibold">
          Schedule
        </h2>
        <Link
          to={`/calendar/create?${new URLSearchParams({ date, view: 'list' })}`}
          className="grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-md border border-gray-300 text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-blue-50"
          aria-label="Create appointment"
          aria-haspopup="dialog"
        >
          {/* Phosphor Plus (regular), MIT license in assets/phosphor-LICENSE.txt. */}
          <svg
            className="size-5"
            viewBox="0 0 256 256"
            fill="currentColor"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z" />
          </svg>
        </Link>
      </div>
      {isPending && (
        <p className="text-sm text-gray-500" role="status">
          Loading time slots…
        </p>
      )}
      {isError && (
        <p className="text-sm text-red-700" role="alert">
          Could not load time slots. {error.message}
        </p>
      )}
      {slots?.length === 0 && (
        <p className="text-sm text-gray-500" role="status">
          No time slots for this date.
        </p>
      )}
      {slots && slots.length > 0 && (
        <ul className="flex flex-col gap-2">
          {slots.map((slot) => (
            <li key={slot.id}>
              <TimeSlot
                slot={slot}
                to={`/calendar/edit?${new URLSearchParams({ date, id: String(slot.id), view: 'list' })}`}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
