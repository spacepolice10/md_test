import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { PlusIcon, SunIcon } from '@phosphor-icons/react'
import type { SlotDate } from './api/apis'
import { useGetTimeSlots } from './hooks/useGetTimeSlots'
import { buildTimelineEntries } from './utils/timelineEntries'
import TimelineTimeSlot from './TimelineTimeSlot'
import { useUpdateTimeSlot } from './hooks/useUpdateTimeSlot'
import { attachTimelineDrag } from './utils/timelineDrag'
import {
  DAY_START,
  DAY_END,
  SLOT_MINUTES,
  earliestBookingMinute,
  toTime,
} from './utils/timelineTime'

const focusClasses =
  'focus-visible:z-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700'
const timeClasses = 'text-xs leading-4 text-gray-600 tabular-nums'

interface TimelineScheduleProps {
  date: SlotDate
  now: Date
}

export default function TimelineSchedule({ date, now }: TimelineScheduleProps) {
  const { data: slots, isPending, isError, error } = useGetTimeSlots({ date })
  const [interactionError, setInteractionError] = useState<string | null>(null)
  const timeline = useRef<HTMLDivElement>(null)
  const { mutateAsync: moveSlot } = useUpdateTimeSlot()

  useEffect(() => {
    if (!timeline.current || !slots || isError) return
    return attachTimelineDrag(timeline.current, {
      slots,
      onMove: (slot, period) => {
        setInteractionError(null)
        return moveSlot({
          id: slot.id,
          params: { starts: toTime(period.start), ends: toTime(period.end) },
        })
      },
      onError: setInteractionError,
    })
  }, [slots, moveSlot, isError])

  const helpId = useId()
  const pastEnd = earliestBookingMinute(date, now)
  const { entries, pastLabelPeriod } = buildTimelineEntries(
    slots ?? [],
    pastEnd,
  )

  return (
    <section
      className="mbs-6 flex flex-col gap-3"
      aria-label="Schedule"
      aria-busy={isPending}
    >
      <p id={helpId} className="text-xs leading-relaxed text-gray-600">
        Tap an open slot to book, or an appointment to edit its time.
        <span className="hidden pointer-fine:inline">
          {' '}
          Drag an appointment to move it. Drag ↕ to resize, up to 2 hours, or
          focus the handle and use arrow keys.
        </span>
      </p>
      {interactionError && (
        <p className="bg-red-50 p-3 text-sm text-red-700" role="alert">
          {interactionError}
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
            ref={timeline}
            className="relative my-2"
            aria-describedby={helpId}
          >
            {Array.from(
              { length: (DAY_END - DAY_START) / SLOT_MINUTES },
              (_, index) => {
                const start = DAY_START + index * SLOT_MINUTES
                return (
                  <div className="grid h-15 grid-cols-timeline" key={start}>
                    <time
                      className={`relative self-start ${timeClasses}`}
                      dateTime={toTime(start)}
                    >
                      <span className="block -translate-y-1/2">
                        {toTime(start)}
                      </span>
                      {start === 12 * 60 && (
                        <span className="absolute inset-s-0 inset-bs-2.5 inline-flex items-baseline gap-1 text-timeline-marker">
                          <SunIcon
                            className="h-icon-cap w-auto shrink-0"
                            aria-hidden="true"
                          />
                          Noon
                        </span>
                      )}
                    </time>
                    <div className="relative">
                      <div
                        className="pointer-events-none absolute inset-s-0 inset-e-0 inset-bs-0 border-bs border-gray-200"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                )
              },
            )}
            {pastEnd > DAY_START && (
              <div
                className="pointer-events-none absolute inset-s-16 inset-e-0 inset-bs-0 rounded-md border-2 border-dotted border-gray-300 bg-gray-50 text-xs text-gray-400"
                style={{
                  blockSize: `${((pastEnd - DAY_START) / (DAY_END - DAY_START)) * 100}%`,
                }}
              >
                {pastLabelPeriod && (
                  <span
                    className="absolute inset-s-0 inset-e-0 grid place-items-center px-booking-gutter"
                    style={{
                      insetBlockStart: `${((pastLabelPeriod.start - DAY_START) / (pastEnd - DAY_START)) * 100}%`,
                      blockSize: `${((pastLabelPeriod.end - pastLabelPeriod.start) / (pastEnd - DAY_START)) * 100}%`,
                    }}
                  >
                    Past
                  </span>
                )}
              </div>
            )}
            {entries.map((entry) => {
              if (entry.kind === 'appointment') {
                return (
                  <TimelineTimeSlot
                    key={entry.slot.id}
                    onError={setInteractionError}
                    slot={entry.slot}
                    limit={entry.limit}
                  />
                )
              }
              const { visible, booking } = entry
              const position = {
                insetBlockStart: `${((visible.start - DAY_START) / (DAY_END - DAY_START)) * 100}%`,
                blockSize: `${((visible.end - visible.start) / (DAY_END - DAY_START)) * 100}%`,
              }
              return (
                <Link
                  key={`booking-${visible.start}`}
                  tabIndex={0}
                  className={`absolute inset-s-16 inset-e-0 flex items-center overflow-clip px-booking-gutter text-gray-500 active:text-gray-800 pointer-fine:hover:bg-sky-50 ${focusClasses}`}
                  style={position}
                  to={`/calendar/timeline/create?${new URLSearchParams({ date, starts: toTime(booking.start), ends: toTime(booking.end) })}`}
                  aria-label={`Create appointment, ${toTime(booking.start)} to ${toTime(booking.end)}`}
                  aria-haspopup="dialog"
                  onKeyDown={(event) => {
                    if (event.key !== ' ') return
                    event.preventDefault()
                    if (!event.repeat) event.currentTarget.click()
                  }}
                >
                  <span
                    className="inline-flex items-center gap-2 text-xs leading-none"
                    aria-hidden="true"
                  >
                    <PlusIcon className="size-icon shrink-0" />
                    <span>Book time</span>
                  </span>
                </Link>
              )
            })}
            <div
              data-drop-preview
              hidden
              aria-hidden="true"
              className="pointer-events-none absolute inset-s-16 inset-e-0 z-3 overflow-clip rounded-lg border-2 border-dashed p-2 text-xs font-semibold data-[valid=false]:border-red-600 data-[valid=false]:bg-red-100/90 data-[valid=false]:text-red-900 data-[valid=true]:border-blue-600 data-[valid=true]:bg-blue-100/90 data-[valid=true]:text-blue-900"
            />
            <p data-drag-status className="sr-only" role="status" />
            <div
              className="pointer-events-none absolute inset-s-16 inset-e-0 inset-bs-full border-bs border-gray-200"
              aria-hidden="true"
            />
            <time
              className={`absolute inset-s-0 inset-bs-full -translate-y-1/2 ${timeClasses}`}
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
