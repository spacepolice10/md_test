import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { formatDate, parseDate } from './utils/calendarDate'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const monthFormat = new Intl.DateTimeFormat('en', {
  month: 'long',
  year: 'numeric',
})
const dayFormat = new Intl.DateTimeFormat('en', { dateStyle: 'full' })
const interactiveClasses =
  'grid cursor-pointer place-items-center rounded-md border border-gray-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-800 active:text-white [@media(hover:hover)_and_(pointer:fine)]:hover:bg-blue-100 [@media(hover:hover)_and_(pointer:fine)]:hover:text-gray-900'

export function DesktopDatePicker() {
  return <DatePickerCalendar compact />
}

export function MobileDatePicker() {
  return <DatePickerCalendar compact={false} />
}

function DatePickerCalendar({ compact }: { compact: boolean }) {
  const [mobileExpanded, setExpanded] = useState(false)
  const expanded = compact || mobileExpanded
  const buttonClasses = `${interactiveClasses} ${compact ? 'min-h-8' : 'min-h-11'}`
  const [searchParams, setSearchParams] = useSearchParams()
  const [today] = useState(() => new Date())
  const selectedDate = parseDate(searchParams.get('date')) ?? today
  const selectedValue = formatDate(selectedDate)
  const todayValue = formatDate(today)
  const firstDay = new Date(selectedDate)
  firstDay.setDate(1)
  const offset = (firstDay.getDay() + 6) % 7
  const lastDay = new Date(firstDay)
  lastDay.setMonth(lastDay.getMonth() + 1, 0)
  const cellCount = Math.ceil((offset + lastDay.getDate()) / 7) * 7
  const firstVisibleCell = expanded
    ? 0
    : Math.floor((offset + selectedDate.getDate() - 1) / 7) * 7
  const visibleCellCount = expanded ? cellCount : 7

  function selectDate(value: string) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      next.set('date', value)
      return next
    })
  }

  function switchMonth(direction: number) {
    const next = new Date(firstDay)
    next.setMonth(next.getMonth() + direction)
    const last = new Date(next)
    last.setMonth(last.getMonth() + 1, 0)
    next.setDate(Math.min(selectedDate.getDate(), last.getDate()))
    selectDate(formatDate(next))
  }

  return (
    <div
      className={
        compact
          ? 'fixed inset-e-4 inset-be-picker-bottom z-10 w-64 max-w-[calc(100vi-2rem)]'
          : 'fixed inset-s-4 inset-e-4 inset-be-picker-bottom z-10 mx-auto max-w-lg'
      }
    >
      {!compact && (
        <div className="pointer-events-none absolute inset-s-0 inset-e-0 inset-be-[calc(100%+--spacing(2))] flex justify-center">
          <button
            type="button"
            className="pointer-events-auto grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-full border border-gray-200 bg-white text-gray-500 shadow-md transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-gray-200 active:text-gray-900 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-gray-100 [@media(hover:hover)_and_(pointer:fine)]:hover:text-gray-700"
            aria-label={expanded ? 'Collapse calendar' : 'Expand calendar'}
            aria-expanded={expanded}
            aria-controls="calendar-dates"
            onClick={() => setExpanded((previous) => !previous)}
          >
            {/* Phosphor CaretDown (regular), MIT license in assets/phosphor-LICENSE.txt. */}
            <svg
              className={`size-4 ${expanded ? '' : 'rotate-180'}`}
              viewBox="0 0 256 256"
              fill="currentColor"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z" />
            </svg>
          </button>
        </div>
      )}
      <section
        className={`max-h-picker-available overflow-y-auto overscroll-contain rounded-xl border border-picker-border bg-white shadow-picker ${compact ? 'p-2 text-xs' : 'p-3'}`}
        aria-labelledby="calendar-title"
      >
        <h2 id="calendar-title" className="sr-only">
          Calendar
        </h2>
        {expanded && (
          <div
            className={`flex items-center justify-between gap-2 ${compact ? 'mbe-1' : 'mbe-3'}`}
          >
            <button
              className={`${buttonClasses} ${compact ? 'min-w-8' : 'min-w-11'}`}
              type="button"
              aria-label="Previous month"
              onClick={() => switchMonth(-1)}
            >
              ←
            </button>
            <h2
              className={`${compact ? 'text-sm' : 'text-[clamp(1rem,0.9rem+0.5vi,1.25rem)]'} font-semibold`}
              aria-live="polite"
            >
              {monthFormat.format(selectedDate)}
            </h2>
            <button
              className={`${buttonClasses} ${compact ? 'min-w-8' : 'min-w-11'}`}
              type="button"
              aria-label="Next month"
              onClick={() => switchMonth(1)}
            >
              →
            </button>
          </div>
        )}
        <div id="calendar-dates" className="grid grid-cols-7 gap-1">
          {weekdays.map((day) => (
            <span
              className={`${compact ? 'py-1' : 'py-2 text-sm'} text-center`}
              key={day}
            >
              {day}
            </span>
          ))}
          {Array.from({ length: visibleCellCount }, (_, index) => {
            const day = firstVisibleCell + index - offset + 1
            if (expanded && (day < 1 || day > lastDay.getDate())) {
              return <span key={`empty-${index}`} aria-hidden="true" />
            }
            const date = new Date(firstDay)
            date.setDate(day)
            const value = formatDate(date)
            const isPast = value < todayValue
            return (
              <button
                type="button"
                key={value}
                className={
                  isPast
                    ? `grid ${compact ? 'min-h-8' : 'min-h-11'} cursor-not-allowed place-items-center rounded-sm border border-gray-200 bg-gray-100 text-gray-400`
                    : `${buttonClasses} aria-pressed:bg-blue-700 aria-pressed:text-white aria-[current=date]:border-blue-700 aria-[current=date]:font-bold`
                }
                disabled={isPast}
                onClick={() => {
                  selectDate(value)
                  setExpanded(false)
                }}
                aria-label={dayFormat.format(date)}
                aria-pressed={value === selectedValue}
                aria-current={value === todayValue ? 'date' : undefined}
              >
                {date.getDate()}
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
