import { Link, useLoaderData, useNavigate, useRouteError, useSearchParams } from 'react-router'
import type { SlotDate, TimeSlot } from './api/time-slots'
import CreateTimeSlotForm from './CreateTimeSlotForm'
import EditTimeSlotForm from './EditTimeSlotForm'

export type TimeSlotDialogData = { date: SlotDate } | { slot: TimeSlot }

function useCalendarLocation() {
  const [searchParams] = useSearchParams()
  const params = new URLSearchParams(searchParams)
  params.delete('id')
  return { pathname: '/calendar', search: params.size ? `?${params}` : '' }
}

export default function TimeSlotDialog() {
  const data = useLoaderData<TimeSlotDialogData>()
  const navigate = useNavigate()
  const calendarLocation = useCalendarLocation()
  const onClose = () => { void navigate(calendarLocation, { replace: true }) }

  return 'slot' in data
    ? <EditTimeSlotForm key={data.slot.id} slot={data.slot} onClose={onClose} />
    : <CreateTimeSlotForm key={data.date} date={data.date} onClose={onClose} />
}

export function TimeSlotDialogError() {
  const error = useRouteError()
  const calendarLocation = useCalendarLocation()

  return (
    <div className="flex flex-col gap-2 [margin-block-start:1rem]" role="alert">
      <p className="text-sm text-red-700">{error instanceof Error ? error.message : 'Could not open the appointment.'}</p>
      <Link to={calendarLocation} replace>Back to calendar</Link>
    </div>
  )
}
