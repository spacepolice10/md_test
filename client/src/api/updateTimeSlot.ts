import {
  timeSlotsApi,
  type UpdateTimeSlotInput,
  type TimeSlotRequestOptions,
} from './apis'

export function updateTimeSlot(
  id: number,
  params: UpdateTimeSlotInput,
  options: TimeSlotRequestOptions = {},
) {
  return timeSlotsApi.update(id, params, options)
}
