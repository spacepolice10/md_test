import { Outlet } from 'react-router'
import { useCalendar } from './CalendarContext'
import Schedule from './Schedule'

export default function ListSchedulePage() {
  const { date } = useCalendar()
  return (
    <>
      <Schedule date={date} />
      <Outlet />
    </>
  )
}
