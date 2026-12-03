import { useLoaderData, useNavigate } from 'react-router'
import type { SlotDate, SlotTime } from './api/apis'
import CreateTimeSlotForm from './CreateTimeSlotForm'

interface CreateTimeSlotDialogData {
  date: SlotDate
  starts?: SlotTime
  ends?: SlotTime
}

export default function CreateTimeSlotDialog() {
  const { date, starts, ends } = useLoaderData<CreateTimeSlotDialogData>()
  const navigate = useNavigate()
  return (
    <CreateTimeSlotForm
      key={`${date}-${starts}-${ends}`}
      date={date}
      starts={starts}
      ends={ends}
      onClose={() => {
        void navigate(
          { pathname: '..', search: `?${new URLSearchParams({ date: date })}` },
          { replace: true },
        )
      }}
    />
  )
}
