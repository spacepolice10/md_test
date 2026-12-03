import { useLoaderData, useNavigate } from 'react-router'
import type { TimeSlot } from './api/apis'
import EditTimeSlotForm from './EditTimeSlotForm'

export default function EditTimeSlotDialog() {
  const { slot } = useLoaderData<{ slot: TimeSlot }>()
  const navigate = useNavigate()
  return (
    <EditTimeSlotForm
      key={slot.id}
      slot={slot}
      onClose={() => {
        void navigate(
          {
            pathname: '..',
            search: `?${new URLSearchParams({ date: slot.date })}`,
          },
          { replace: true },
        )
      }}
    />
  )
}
