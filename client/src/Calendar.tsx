import { useState } from 'react'
import { Outlet, useSearchParams } from 'react-router'
import DatePicker from './DatePicker'
import Schedule from './Schedule'
import TimelineSchedule from './TimelineSchedule'
import Tomorrow from './Tomorrow'
import { formatDate, parseDate } from './utils/calendarDate'

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'full' })

export default function Calendar() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [today] = useState(() => new Date())
  const selectedDate = parseDate(searchParams.get('date')) ?? today
  const date = formatDate(selectedDate)

  return (
    <div className="calendar-layout min-h-svh content-start pbs-page-start pbe-schedule-clearance">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Schedule</h1>
          <p
            className="[margin-block-start:0.25rem] text-sm text-gray-600"
            aria-live="polite"
          >
            {dateFormat.format(selectedDate)}
          </p>
        </div>
        <div
          className="flex gap-1 rounded-xl border border-gray-200 bg-gray-100 p-1"
          role="group"
          aria-label="Schedule view"
        >
          {['timeline', 'list'].map((view) => (
            <button
              key={view}
              type="button"
              className="min-h-11 cursor-pointer rounded-lg px-4 text-gray-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-100 aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-blue-700 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-blue-50"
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
      </header>
      {searchParams.get('view') === 'list' ? (
        <Schedule date={date} />
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <TimelineSchedule key={date} date={date} />
          <Tomorrow />
        </div>
      )}
      <DatePicker />
      <Outlet />
    </div>
  )
}
