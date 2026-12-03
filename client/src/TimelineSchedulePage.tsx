import { Outlet } from 'react-router'
import { useCalendar } from './CalendarContext'
import TimelineSchedule from './TimelineSchedule'
import Tomorrow from './Tomorrow'

export default function TimelineSchedulePage() {
  const { date, now } = useCalendar()
  return (
    <>
      <div className="grid grid-cols-schedule gap-2">
        <TimelineSchedule key={date} date={date} now={now} />
        <Tomorrow />
      </div>
      <Outlet />
    </>
  )
}
