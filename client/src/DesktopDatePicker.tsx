import { useId } from 'react'
import CalendarGrid from './CalendarGrid'

export default function DesktopDatePicker() {
  const titleId = useId()

  return (
    <section
      className="fixed inset-e-4 inset-be-picker-bottom z-10 max-h-picker-available w-64 max-w-picker-inline-available overflow-y-auto overscroll-contain rounded-xl border border-picker-border bg-white p-2 text-xs shadow-picker"
      aria-labelledby={titleId}
    >
      <h2 id={titleId} className="sr-only">
        Calendar
      </h2>
      <CalendarGrid compact />
    </section>
  )
}
