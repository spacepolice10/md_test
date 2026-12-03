import type { TimeSlot } from './api/time-slots'
import { useUpdateTimeSlot } from './hooks/useUpdateTimeSlot'
import { useDeleteTimeSlot } from './hooks/useDeleteTimeSlot'
import TimeSlotForm from './TimeSlotForm'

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
  const failed = removal.isError ? removal : update

  return (
    <TimeSlotForm
      title="Edit appointment"
      values={slot}
      submitLabel="Save"
      pendingLabel="Saving…"
      isPending={update.isPending || removal.isPending}
      isDeleting={removal.isPending}
      error={failed.error}
      validationErrors={failed.validationErrors}
      reset={() => {
        update.reset()
        removal.reset()
      }}
      onSubmit={(params, close) =>
        update.mutate({ id: slot.id, params }, { onSuccess: close })
      }
      onDelete={(close) => removal.mutate(slot.id, { onSuccess: close })}
      onClose={onClose}
    />
  )
}
