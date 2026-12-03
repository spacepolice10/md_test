import { useDatePicker } from './hooks/useDatePicker'
import { dateFormat, weekdays } from './utils/calendarDateHelpers'

interface CalendarGridProps {
  id?: string
  compact?: boolean
  showMonth?: boolean
  onSelect?: () => void
}

export default function CalendarGrid({
  id,
  compact = false,
  showMonth = true,
  onSelect,
}: CalendarGridProps) {
  const { monthLabel, days, selectDate, switchMonth } = useDatePicker(showMonth)
  const buttonHeight = compact ? 'min-h-8' : 'min-h-11'
  const buttonClasses = `${buttonHeight} grid cursor-pointer place-items-center rounded-md border border-gray-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-800 active:text-white pointer-fine:hover:bg-blue-100 pointer-fine:hover:text-gray-900`
  return (
    <>
      {showMonth && (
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
          <h3
            className={`font-semibold ${compact ? 'text-sm' : 'text-calendar-month'}`}
            aria-live="polite"
          >
            {monthLabel}
          </h3>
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
      <div id={id} className="grid grid-cols-7 gap-1">
        {weekdays.map((day) => (
          <span
            className={
              compact ? 'py-1 text-center' : 'py-2 text-center text-sm'
            }
            key={day}
          >
            {day}
          </span>
        ))}
        {days.map((day, index) =>
          day ? (
            <button
              type="button"
              key={day.value}
              className={
                day.isPast
                  ? `${buttonHeight} grid cursor-not-allowed place-items-center rounded-sm border border-gray-200 bg-gray-100 text-gray-400`
                  : `${buttonClasses} aria-pressed:bg-blue-700 aria-pressed:text-white aria-[current=date]:border-blue-700 aria-[current=date]:font-bold`
              }
              disabled={day.isPast}
              onClick={() => {
                selectDate(day.value)
                onSelect?.()
              }}
              aria-label={dateFormat.format(day.date)}
              aria-pressed={day.isSelected}
              aria-current={day.isToday ? 'date' : undefined}
            >
              {day.date.getUTCDate()}
            </button>
          ) : (
            <span key={`empty-${index}`} aria-hidden="true" />
          ),
        )}
      </div>
    </>
  )
}
