import type { CreateTimeSlotInput, TimeSlotApiError } from '../api/apis'
import { toMinutes } from './timelineTime'

/** Normalize native form data and validate the appointment duration. */
export function parseTimeSlotForm(data: FormData) {
  const params: CreateTimeSlotInput = {
    name: String(data.get('name') ?? '').trim() || null,
    date: String(data.get('date')),
    starts: String(data.get('starts')),
    ends: String(data.get('ends')),
  }
  const duration = toMinutes(params.ends) - toMinutes(params.starts)
  const errors: Pick<TimeSlotApiError, 'field' | 'message'>[] = []
  if (!Number.isFinite(duration) || duration < 30 || duration > 120) {
    errors.push({
      field: 'ends',
      message: 'End time must be 30 minutes to 2 hours after start time.',
    })
  }
  return { params, errors }
}
