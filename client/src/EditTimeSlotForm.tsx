import { useState, type FormEvent } from 'react'
import type { TimeSlot } from './api/apis'
import { useUpdateTimeSlot } from './hooks/useUpdateTimeSlot'
import { useDeleteTimeSlot } from './hooks/useDeleteTimeSlot'
import TimeSlotForm from './TimeSlotForm'
import type { TimeSlotFieldError } from './TimeSlotFields'
import { parseTimeSlotForm } from './utils/timeSlotFormHelpers'

interface EditTimeSlotFormProps {
  slot: TimeSlot
  onClose: () => void
}

export default function EditTimeSlotForm({
  slot,
  onClose,
}: EditTimeSlotFormProps) {
  const update = useUpdateTimeSlot()
  const removal = useDeleteTimeSlot()
  const [clientErrors, setClientErrors] = useState<TimeSlotFieldError[]>([])
  const failed = removal.isError ? removal : update
  const isPending = update.isPending || removal.isPending

  function reset() {
    update.reset()
    removal.reset()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isPending) return
    reset()
    const { params, errors } = parseTimeSlotForm(
      new FormData(event.currentTarget),
    )
    setClientErrors(errors)
    if (errors.length > 0) return
    update.mutate({ id: slot.id, params }, { onSuccess: onClose })
  }

  function handleDelete() {
    if (
      isPending ||
      !window.confirm('Delete this appointment? This cannot be undone.')
    )
      return
    reset()
    setClientErrors([])
    removal.mutate(slot.id, { onSuccess: onClose })
  }

  return (
    <TimeSlotForm
      title="Edit appointment"
      values={slot}
      isPending={isPending}
      error={failed.error}
      validationErrors={failed.validationErrors}
      clientErrors={clientErrors}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <button
        type="submit"
        disabled={isPending}
        className="min-h-11 w-full cursor-pointer rounded-md bg-blue-700 px-4 py-2 font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-900 disabled:cursor-wait disabled:opacity-60 pointer-fine:hover:bg-blue-800"
      >
        {update.isPending ? 'Saving…' : 'Save'}
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={handleDelete}
        className="min-h-11 w-full cursor-pointer rounded-md px-4 py-2 font-medium text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-red-100 disabled:cursor-wait disabled:opacity-60 pointer-fine:hover:bg-red-50"
      >
        {removal.isPending ? 'Deleting…' : 'Delete'}
      </button>
    </TimeSlotForm>
  )
}
