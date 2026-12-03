import { createContext, useContext } from 'react'

interface CalendarState {
  now: Date
  selectedDate: Date
  date: string
}

export const CalendarContext = createContext<CalendarState | null>(null)

export function useCalendar() {
  const calendar = useContext(CalendarContext)
  if (!calendar) throw new Error('Calendar context is required.')
  return calendar
}
