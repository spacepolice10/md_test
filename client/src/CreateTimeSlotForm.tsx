import { useState, type FormEvent } from 'react'
import type { SlotDate, SlotTime } from './api/apis'
import { useCreateTimeSlot } from './hooks/useCreateTimeSlot'
import TimeSlotForm from './TimeSlotForm'
import type { TimeSlotFieldError } from './TimeSlotFields'
import { parseTimeSlotForm } from './utils/timeSlotFormHelpers'

interface CreateTimeSlotFormProps {
  date: SlotDate
  starts?: SlotTime
  ends?: SlotTime
  onClose: () => void
}

export default function CreateTimeSlotForm({
  date,
  starts = '09:00',
  ends = '09:30',
  onClose,
}: CreateTimeSlotFormProps) {
  const mutation = useCreateTimeSlot()
  const [clientErrors, setClientErrors] = useState<TimeSlotFieldError[]>([])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending) return
    mutation.reset()
    const { params, errors } = parseTimeSlotForm(
      new FormData(event.currentTarget),
    )
    setClientErrors(errors)
    if (errors.length > 0) return
    mutation.mutate(params, { onSuccess: onClose })
  }

  return (
    <TimeSlotForm
      title="New appointment"
      values={{ date, starts, ends }}
      isPending={mutation.isPending}
      error={mutation.error}
      validationErrors={mutation.validationErrors}
      clientErrors={clientErrors}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <button
        type="submit"
        disabled={mutation.isPending}
        className="min-h-11 w-full cursor-pointer rounded-md bg-blue-700 px-4 py-2 font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-900 disabled:cursor-wait disabled:opacity-60 pointer-fine:hover:bg-blue-800"
      >
        {mutation.isPending ? 'Creating…' : 'Create appointment'}
      </button>
    </TimeSlotForm>
  )
}
