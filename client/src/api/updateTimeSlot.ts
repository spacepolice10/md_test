import {
  timeSlotsApi,
  type UpdateTimeSlotInput,
  type TimeSlotRequestOptions,
} from './time-slots'

export function updateTimeSlot(
  id: number,
  params: UpdateTimeSlotInput,
  options: TimeSlotRequestOptions = {},
) {
  return timeSlotsApi.update(id, params, options)
}
