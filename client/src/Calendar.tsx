import { CalendarContext } from './CalendarContext'
import { useCurrentTime } from './hooks/useCurrentTime'
import { NavLink, Outlet, useSearchParams } from 'react-router'
import DatePicker from './DatePicker'
import { dateFormat, formatDate, parseDate } from './utils/calendarDateHelpers'

export default function Calendar() {
  const [searchParams] = useSearchParams()
  const now = useCurrentTime()
  const selectedDate = parseDate(searchParams.get('date')) ?? now
  const date = formatDate(selectedDate)

  return (
    <div className="grid min-h-svh grid-cols-calendar content-start pbs-page-start pbe-schedule-clearance *:col-start-2">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Schedule</h1>
          <span className="mbs-1 text-sm text-gray-600" aria-live="polite">
            {dateFormat.format(selectedDate)}
          </span>
          <span className="text-xs text-gray-500"> (UTC)</span>
        </div>
        <nav
          className="flex gap-1 rounded-xl border border-gray-200 bg-gray-100 p-1"
          aria-label="Schedule view"
        >
          <NavLink
            to={{
              pathname: '/calendar/timeline',
              search: `?${new URLSearchParams({ date })}`,
            }}
            className={({ isActive }) =>
              `relative grid min-h-11 place-items-center rounded-lg px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-100 active:text-link-active pointer-fine:hover:bg-blue-50 ${isActive ? 'bg-white text-blue-700' : 'text-gray-600'}`
            }
          >
            Timeline
            <p className="absolute inset-e-2 inset-be-1 -rotate-20 text-xs text-gray-300">
              beta
            </p>
          </NavLink>
          <NavLink
            to={{
              pathname: '/calendar/list',
              search: `?${new URLSearchParams({ date })}`,
            }}
            className={({ isActive }) =>
              `grid min-h-11 place-items-center rounded-lg px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-100 active:text-link-active pointer-fine:hover:bg-blue-50 ${isActive ? 'bg-white text-blue-700' : 'text-gray-600'}`
            }
          >
            List
          </NavLink>
        </nav>
      </header>
      <CalendarContext value={{ date, selectedDate, now }}>
        <Outlet />
        <DatePicker />
      </CalendarContext>
    </div>
  )
}
