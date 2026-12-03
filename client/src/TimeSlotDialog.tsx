import {
  Link,
  useLoaderData,
  useNavigate,
  useRouteError,
  useSearchParams,
} from 'react-router'
import type { SlotDate, TimeSlot } from './api/time-slots'
import CreateTimeSlotForm from './CreateTimeSlotForm'
import EditTimeSlotForm from './EditTimeSlotForm'

export type TimeSlotDialogData =
  { date: SlotDate; starts?: string; ends?: string } | { slot: TimeSlot }

function useCalendarLocation() {
  const [searchParams] = useSearchParams()
  const params = new URLSearchParams(searchParams)
  params.delete('id')
  params.delete('starts')
  params.delete('ends')
  return { pathname: '/calendar', search: params.size ? `?${params}` : '' }
}

export default function TimeSlotDialog() {
  const data = useLoaderData<TimeSlotDialogData>()
  const navigate = useNavigate()
  const calendarLocation = useCalendarLocation()
  const onClose = () => {
    void navigate(calendarLocation, { replace: true })
  }

  return 'slot' in data ? (
    <EditTimeSlotForm key={data.slot.id} slot={data.slot} onClose={onClose} />
  ) : (
    <CreateTimeSlotForm
      key={`${data.date}-${data.starts}-${data.ends}`}
      date={data.date}
      starts={data.starts}
      ends={data.ends}
      onClose={onClose}
    />
  )
}

export function TimeSlotDialogError() {
  const error = useRouteError()
  const calendarLocation = useCalendarLocation()

  return (
    <div className="[margin-block-start:1rem] flex flex-col gap-2" role="alert">
      <p className="text-sm text-red-700">
        {error instanceof Error
          ? error.message
          : 'Could not open the appointment.'}
      </p>
      <Link to={calendarLocation} replace>
        Back to calendar
      </Link>
    </div>
  )
}
