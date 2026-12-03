import { useCalendar } from '../CalendarContext'
import { useSearchParams } from 'react-router'
import { formatDate, monthFormat } from '../utils/calendarDateHelpers'

/** Shared date selection and calendar calculations, independent of either layout. */
export function useDatePicker(showMonth: boolean) {
  const [, setSearchParams] = useSearchParams()
  const { now, selectedDate, date: selectedValue } = useCalendar()
  const todayValue = formatDate(now)
  const firstDay = new Date(selectedDate)
  firstDay.setUTCDate(1)
  const offset = (firstDay.getUTCDay() + 6) % 7
  const lastDay = new Date(firstDay)
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0)
  const cellCount = Math.ceil((offset + lastDay.getUTCDate()) / 7) * 7
  const weekStart = Math.floor((offset + selectedDate.getUTCDate() - 1) / 7) * 7

  function dayAt(index: number) {
    const date = new Date(firstDay)
    date.setUTCDate(index - offset + 1)
    const value = formatDate(date)
    return {
      date,
      value,
      isPast: value < todayValue,
      isSelected: value === selectedValue,
      isToday: value === todayValue,
    }
  }

  const days = Array.from({ length: showMonth ? cellCount : 7 }, (_, index) => {
    if (!showMonth) return dayAt(weekStart + index)
    const day = index - offset + 1
    return day < 1 || day > lastDay.getUTCDate() ? null : dayAt(index)
  })

  function selectDate(value: string) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      next.set('date', value)
      return next
    })
  }

  function switchMonth(direction: number) {
    const next = new Date(firstDay)
    next.setUTCMonth(next.getUTCMonth() + direction)
    const last = new Date(next)
    last.setUTCMonth(last.getUTCMonth() + 1, 0)
    next.setUTCDate(Math.min(selectedDate.getUTCDate(), last.getUTCDate()))
    selectDate(formatDate(next))
  }

  return {
    monthLabel: monthFormat.format(selectedDate),
    days,
    selectDate,
    switchMonth,
  }
}
