import { useState, type KeyboardEvent, type MouseEvent } from 'react'
import { Outlet, useSearchParams } from 'react-router'
import { formatDate, parseDate } from './utils/calendarDate'
import Schedule from './Schedule'
import TimelineSchedule from './TimelineSchedule'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const monthFormat = new Intl.DateTimeFormat('en', {
  month: 'long',
  year: 'numeric',
})
const dayFormat = new Intl.DateTimeFormat('en', { dateStyle: 'full' })
const interactiveClasses =
  'grid min-h-11 cursor-pointer place-items-center rounded-md border border-gray-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-800 active:text-white [@media(hover:hover)_and_(pointer:fine)]:hover:bg-blue-100 [@media(hover:hover)_and_(pointer:fine)]:hover:text-gray-900'

export default function Calendar() {
  const [expanded, setExpanded] = useState(false)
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

  function handleDay(
    event: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>,
  ) {
    if ('key' in event && event.key !== 'Enter' && event.key !== ' ') return
    if (!(event.target instanceof Element)) return
    const day = event.target.closest<HTMLSpanElement>('span[data-date]')
    if (!day || !event.currentTarget.contains(day) || !day.dataset.date) return
    if (day.dataset.date < todayValue) return
    event.preventDefault()
    selectDate(day.dataset.date)
    setExpanded(false)
  }

  return (
    <section className="w-full max-w-lg" aria-labelledby="calendar-title">
      <h1 id="calendar-title" className="sr-only">
        Calendar
      </h1>
      <div className="[margin-block-start:1.5rem] [margin-block-end:1rem] flex items-center justify-between gap-2">
        <button
          className={`${interactiveClasses} min-w-11`}
          type="button"
          aria-label="Previous month"
          onClick={() => switchMonth(-1)}
        >
          ←
        </button>
        <h2
          className="text-[clamp(1rem,0.9rem+0.5vi,1.25rem)] font-semibold"
          aria-live="polite"
        >
          {monthFormat.format(selectedDate)}
        </h2>
        <button
          className={`${interactiveClasses} min-w-11`}
          type="button"
          aria-label="Next month"
          onClick={() => switchMonth(1)}
        >
          →
        </button>
      </div>
      <div
        id="calendar-dates"
        className="grid grid-cols-7 gap-1"
        onClick={handleDay}
        onKeyDown={handleDay}
      >
        {weekdays.map((day) => (
          <span className="py-2 text-center text-sm" key={day}>
            {day}
          </span>
        ))}
        {Array.from({ length: visibleCellCount }, (_, index) => {
          const day = firstVisibleCell + index - offset + 1
          if (day < 1 || day > lastDay.getDate()) {
            return <span key={`empty-${index}`} aria-hidden="true" />
          }
          const date = new Date(firstDay)
          date.setDate(day)
          const value = formatDate(date)
          const isPast = value < todayValue
          return (
            <span
              key={value}
              className={
                isPast
                  ? 'grid min-h-11 cursor-not-allowed place-items-center rounded-md border border-gray-200 bg-gray-100 text-gray-400'
                  : `${interactiveClasses} aria-pressed:bg-blue-700 aria-pressed:text-white aria-[current=date]:border-blue-700 aria-[current=date]:font-bold`
              }
              data-date={value}
              role="button"
              tabIndex={isPast ? -1 : 0}
              aria-disabled={isPast || undefined}
              aria-label={dayFormat.format(date)}
              aria-pressed={value === selectedValue}
              aria-current={value === todayValue ? 'date' : undefined}
            >
              {day}
            </span>
          )
        })}
      </div>
      <div className="[margin-block-start:0.25rem] flex justify-center">
        <button
          type="button"
          className="grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-md text-gray-500 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-gray-200 active:text-gray-900 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-gray-100 [@media(hover:hover)_and_(pointer:fine)]:hover:text-gray-700"
          aria-label={expanded ? 'Collapse calendar' : 'Expand calendar'}
          aria-expanded={expanded}
          aria-controls="calendar-dates"
          onClick={() => setExpanded((previous) => !previous)}
        >
          {/* Phosphor CaretDown (regular), MIT license in assets/phosphor-LICENSE.txt. */}
          <svg
            className={`size-4 ${expanded ? 'rotate-180' : ''}`}
            viewBox="0 0 256 256"
            fill="currentColor"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z" />
          </svg>
        </button>
      </div>
      <div
        className="[margin-block-start:1rem] flex gap-1 rounded-xl border border-gray-200 bg-gray-100 p-1"
        role="group"
        aria-label="Schedule view"
      >
        {['timeline', 'list'].map((view) => (
          <button
            key={view}
            type="button"
            className="min-h-11 flex-1 cursor-pointer rounded-lg text-gray-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-100 aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-blue-700 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-blue-50"
            aria-pressed={(searchParams.get('view') ?? 'timeline') === view}
            onClick={() =>
              setSearchParams((previous) => {
                const next = new URLSearchParams(previous)
                next.set('view', view)
                return next
              })
            }
          >
            {view === 'timeline' ? 'Timeline' : 'List'}
          </button>
        ))}
      </div>
      {searchParams.get('view') === 'list' ? (
        <Schedule date={selectedValue} />
      ) : (
        <TimelineSchedule key={selectedValue} date={selectedValue} />
      )}
      <Outlet />
    </section>
  )
}
