import {
  useEffect,
  useId,
  useRef,
  type FormEventHandler,
  type ReactNode,
} from 'react'
import {
  TimeSlotsApiError,
  type CreateTimeSlotInput,
  type TimeSlotApiError,
} from './api/apis'
import TimeSlotFields, { type TimeSlotFieldError } from './TimeSlotFields'

interface TimeSlotFormProps {
  title: string
  values: CreateTimeSlotInput
  isPending: boolean
  error: Error | null
  validationErrors: TimeSlotApiError[]
  clientErrors: TimeSlotFieldError[]
  onSubmit: FormEventHandler<HTMLFormElement>
  onClose: () => void
  children: ReactNode
}

const buttonClasses =
  'min-h-11 cursor-pointer rounded-md px-4 py-2 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-wait disabled:opacity-60'

export default function TimeSlotForm({
  title,
  values,
  isPending,
  error,
  validationErrors,
  onSubmit,
  onClose,
  clientErrors,
  children,
}: TimeSlotFormProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  function close() {
    dialog.current?.close()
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
      closedby="any"
      ref={dialog}
      className="m-auto max-h-dialog-available w-dialog overflow-y-auto rounded-lg border border-gray-300 bg-white p-6 text-gray-900 shadow-xl backdrop:bg-black/30"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={onSubmit}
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
          {children}
          <button
            className={`${buttonClasses} w-full border border-gray-300 active:bg-gray-200 pointer-fine:hover:bg-gray-100`}
            type="button"
            onClick={close}
          >
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  )
}
