import type { SlotDate } from './api/time-slots'
import { useCreateTimeSlot } from './hooks/useCreateTimeSlot'
import TimeSlotForm from './TimeSlotForm'

interface CreateTimeSlotFormProps {
  date: SlotDate
  onClose: () => void
}

export default function CreateTimeSlotForm({ date, onClose }: CreateTimeSlotFormProps) {
  const mutation = useCreateTimeSlot()

  return (
    <TimeSlotForm
      title="New appointment"
      values={{ date, starts: '09:00', ends: '09:30' }}
      submitLabel="Create appointment"
      pendingLabel="Creating…"
      isPending={mutation.isPending}
      error={mutation.error}
      validationErrors={mutation.validationErrors}
      reset={mutation.reset}
      onSubmit={(params, close) => mutation.mutate(params, { onSuccess: close })}
      onClose={onClose}
    />
  )
}
