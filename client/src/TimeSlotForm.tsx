import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  TimeSlotsApiError,
  type CreateTimeSlotInput,
  type TimeSlotApiError,
} from './api/time-slots'
import TimeSlotFields, { type TimeSlotFieldError } from './TimeSlotFields'

interface TimeSlotFormProps {
  title: string
  values: CreateTimeSlotInput
  submitLabel: string
  pendingLabel: string
  isPending: boolean
  isDeleting?: boolean
  error: Error | null
  validationErrors: TimeSlotApiError[]
  onSubmit: (params: CreateTimeSlotInput, close: () => void) => void
  onDelete?: (close: () => void) => void
  onClose: () => void
  reset: () => void
}

const buttonClasses =
  'min-h-11 cursor-pointer rounded-md px-4 py-2 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-wait disabled:opacity-60'

export default function TimeSlotForm({
  title,
  values,
  submitLabel,
  pendingLabel,
  isPending,
  isDeleting = false,
  error,
  validationErrors,
  onSubmit,
  onDelete,
  onClose,
  reset,
}: TimeSlotFormProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [clientErrors, setClientErrors] = useState<TimeSlotFieldError[]>([])

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  function close() {
    dialog.current?.close()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isPending) return
    const data = new FormData(event.currentTarget)
    const params: CreateTimeSlotInput = {
      name: String(data.get('name') ?? '').trim() || null,
      date: String(data.get('date')),
      starts: String(data.get('starts')),
      ends: String(data.get('ends')),
    }
    const minutes = (time: string) => {
      const [hours, minutes] = time.split(':').map(Number)
      return hours * 60 + minutes
    }
    const duration = minutes(params.ends) - minutes(params.starts)
    reset()
    if (duration < 30 || duration > 120) {
      setClientErrors([
        {
          field: 'ends',
          message: 'End time must be 30 minutes to 2 hours after start time.',
        },
      ])
      return
    }
    setClientErrors([])
    onSubmit(params, close)
  }

  const errors =
    clientErrors.length > 0
      ? clientErrors
      : validationErrors.length > 0
        ? validationErrors
        : error
          ? [{ field: 'base' as const, message: error.message }]
          : []

  return (
    <dialog
      ref={dialog}
      className="m-auto max-h-[calc(100svh-2rem)] w-[min(28rem,calc(100%-2rem))] overflow-y-auto rounded-lg border border-gray-300 bg-white p-6 text-gray-900 shadow-xl backdrop:bg-black/30"
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        if (isPending) event.preventDefault()
      }}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={handleSubmit}
        aria-busy={isPending}
      >
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <TimeSlotFields values={values} disabled={isPending} errors={errors} />
        {error instanceof TimeSlotsApiError && error.status === 409 && (
          <p className="text-sm text-red-700" role="alert">
            The schedule has been refreshed. Choose another time and try again.
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {onDelete && (
            <button
              className={`${buttonClasses} [margin-inline-end:auto] text-red-700 active:bg-red-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-red-50`}
              type="button"
              disabled={isPending}
              onClick={() => {
                if (
                  !window.confirm(
                    'Delete this appointment? This cannot be undone.',
                  )
                )
                  return
                reset()
                setClientErrors([])
                onDelete(close)
              }}
            >
              {isDeleting ? 'Deleting…' : 'Delete'}
            </button>
          )}
          <button
            className={`${buttonClasses} border border-gray-300 active:bg-gray-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-gray-100`}
            type="button"
            disabled={isPending}
            onClick={close}
          >
            Cancel
          </button>
          <button
            className={`${buttonClasses} bg-blue-700 text-white active:bg-blue-900 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-blue-800`}
            type="submit"
            disabled={isPending}
          >
            {isPending && !isDeleting ? pendingLabel : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}
