import { timeSlotsApi, type TimeSlotRequestOptions } from './time-slots'

export function deleteTimeSlot(
  id: number,
  options: TimeSlotRequestOptions = {},
) {
  return timeSlotsApi.delete(id, options)
}
