import { useId } from 'react'
import { useCalendar } from './CalendarContext'
import { formatDate } from './utils/calendarDateHelpers'
import type { CreateTimeSlotInput, TimeSlotApiError } from './api/apis'

export type TimeSlotFieldError = Pick<TimeSlotApiError, 'field' | 'message'>

interface TimeSlotFieldsProps {
  values: CreateTimeSlotInput
  disabled: boolean
  errors: TimeSlotFieldError[]
}

const inputClasses =
  'block min-h-11 min-w-0 w-full max-w-full appearance-none rounded-md border border-gray-300 bg-white px-3 py-2 text-base aria-invalid:border-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700'

export default function TimeSlotFields({
  values,
  disabled,
  errors,
}: TimeSlotFieldsProps) {
  const id = useId()
  const { now } = useCalendar()

  function fieldErrorProps(field: TimeSlotApiError['field']) {
    const ids = errors.flatMap((error, index) =>
      error.field === field ? [`${id}-error-${index}`] : [],
    )
    return {
      'aria-invalid': ids.length > 0 || undefined,
      'aria-describedby': ids.length > 0 ? ids.join(' ') : undefined,
    }
  }

  return (
    <>
      <fieldset className="flex min-w-0 flex-col gap-4" disabled={disabled}>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
          Name (optional)
          <input
            className={inputClasses}
            type="text"
            name="name"
            defaultValue={values.name ?? ''}
            {...fieldErrorProps('name')}
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
          Date
          <input
            className={inputClasses}
            type="date"
            name="date"
            defaultValue={values.date}
            min={formatDate(now)}
            required
            {...fieldErrorProps('date')}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
            Start time
            <input
              className={inputClasses}
              type="time"
              name="starts"
              defaultValue={values.starts.slice(0, 5)}
              min="09:00"
              max="17:30"
              step={60}
              required
              {...fieldErrorProps('starts')}
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
            End time
            <input
              className={inputClasses}
              type="time"
              name="ends"
              defaultValue={values.ends.slice(0, 5)}
              min="09:30"
              max="18:00"
              step={60}
              required
              {...fieldErrorProps('ends')}
            />
          </label>
        </div>
      </fieldset>
      {errors.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-red-700" role="alert">
          {errors.map((error, index) => (
            <li id={`${id}-error-${index}`} key={`${error.field}-${index}`}>
              {error.message}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
