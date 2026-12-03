import { useId, useState } from 'react'
import { Link } from 'react-router'
import { PlusIcon, SunIcon } from '@phosphor-icons/react'
import type { SlotDate } from './api/time-slots'
import { useGetTimeSlots } from './hooks/useGetTimeSlots'
import TimelineTimeSlot from './TimelineTimeSlot'
import {
  DAY_START,
  DAY_END,
  SLOT_MINUTES,
  bookingPeriod,
  freePeriods,
  toMinutes,
  toTime,
} from './utils/timelineTime'

const focusClasses =
  'focus-visible:z-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700'
const timeClasses = 'text-xs leading-4 text-gray-600 tabular-nums'

interface TimelineScheduleProps {
  date: SlotDate
}

export default function TimelineSchedule({ date }: TimelineScheduleProps) {
  const { data: slots, isPending, isError, error } = useGetTimeSlots({ date })
  const [resizeError, setResizeError] = useState<string | null>(null)
  const titleId = useId()
  const helpId = useId()
  const sorted = [...(slots ?? [])].sort(
    (a, b) => toMinutes(a.starts) - toMinutes(b.starts),
  )
  const occupiedPeriods = sorted.map((slot) => ({
    start: toMinutes(slot.starts),
    end: toMinutes(slot.ends),
  }))

  return (
    <section
      className="[margin-block-start:1.5rem] flex flex-col gap-3"
      aria-labelledby={titleId}
      aria-busy={isPending}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={titleId} className="text-lg font-semibold">
          Schedule
        </h2>
        <span className="text-xs text-gray-600">09:00–18:00 UTC</span>
      </header>
      <p id={helpId} className="text-xs leading-relaxed text-gray-600">
        Tap an open slot to book, or an appointment to edit its time.
        <span className="hidden [@media(pointer:fine)]:inline">
          {' '}
          Drag ↕ to resize, up to 2 hours, or focus the handle and use arrow
          keys.
        </span>
      </p>
      {resizeError && (
        <p className="bg-red-50 p-3 text-sm text-red-700" role="alert">
          {resizeError}
        </p>
      )}
      {isPending && <p role="status">Loading time slots…</p>}
      {isError && (
        <p role="alert">Could not load time slots. {error.message}</p>
      )}
      {slots && !isError && (
        <>
          {slots.length === 0 && (
            <p className="text-xs leading-relaxed text-gray-600" role="status">
              Your day is open. Choose a time below.
            </p>
          )}
          <div
            className="relative [margin-block:0.5rem]"
            aria-describedby={helpId}
          >
            {Array.from(
              { length: (DAY_END - DAY_START) / SLOT_MINUTES },
              (_, index) => {
                const start = DAY_START + index * SLOT_MINUTES
                const end = start + SLOT_MINUTES
                const available = freePeriods(start, end, occupiedPeriods)
                return (
                  <div
                    className="grid h-15 grid-cols-[4rem_minmax(0,1fr)]"
                    key={start}
                  >
                    <time
                      className={`relative self-start ${timeClasses}`}
                      dateTime={toTime(start)}
                    >
                      <span className="block -translate-y-1/2">
                        {toTime(start)}
                      </span>
                      {start === 12 * 60 && (
                        <span className="absolute [inset-inline-start:0] [inset-block-start:0.625rem] inline-flex items-baseline gap-1 text-[0.625rem]">
                          <SunIcon
                            className="shrink-0 [block-size:1.2cap] [inline-size:auto]"
                            aria-hidden="true"
                          />
                          Noon
                        </span>
                      )}
                    </time>
                    <div className="relative">
                      <div
                        className="pointer-events-none absolute [inset-inline:0] [inset-block-start:0] [border-block-start:1px_solid_var(--color-gray-200)]"
                        aria-hidden="true"
                      />
                      {available.map((period) => {
                        const booking = bookingPeriod(period, occupiedPeriods)
                        return (
                          <Link
                            key={period.start}
                            className={`absolute [inset-inline:0] flex items-center overflow-clip [padding-inline:clamp(0.75rem,3vi,1.25rem)] text-gray-500 active:text-gray-800 [@media(hover:hover)_and_(pointer:fine)]:hover:text-gray-700 ${focusClasses}`}
                            style={{
                              insetBlockStart: `${((period.start - start) / SLOT_MINUTES) * 100}%`,
                              blockSize: `${((period.end - period.start) / SLOT_MINUTES) * 100}%`,
                            }}
                            to={`/calendar/create?${new URLSearchParams({ date, starts: toTime(booking.start), ends: toTime(booking.end), view: 'timeline' })}`}
                            aria-label={`Create appointment, ${toTime(booking.start)} to ${toTime(booking.end)}`}
                            aria-haspopup="dialog"
                          >
                            <span
                              className="inline-flex items-center gap-2 text-xs leading-none"
                              aria-hidden="true"
                            >
                              <PlusIcon className="size-[1em] shrink-0" />
                              <span>Book time</span>
                            </span>
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                )
              },
            )}
            {sorted.map((slot, index) => (
              <TimelineTimeSlot
                onError={setResizeError}
                key={`${slot.id}-${slot.starts}-${slot.ends}`}
                slot={slot}
                limit={Math.min(
                  DAY_END,
                  toMinutes(sorted[index + 1]?.starts ?? '18:00'),
                )}
              />
            ))}
            <div
              className="pointer-events-none absolute [inset-inline:4rem_0] [inset-block-start:100%] [border-block-start:1px_solid_var(--color-gray-200)]"
              aria-hidden="true"
            />
            <time
              className={`absolute [inset-inline-start:0] [inset-block-start:100%] -translate-y-1/2 ${timeClasses}`}
              dateTime="18:00"
            >
              18:00
            </time>
          </div>
        </>
      )}
    </section>
  )
}
