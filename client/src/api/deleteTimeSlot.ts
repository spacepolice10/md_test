import { timeSlotsApi, type TimeSlotRequestOptions } from './apis'

export function deleteTimeSlot(
  id: number,
  options: TimeSlotRequestOptions = {},
) {
  return timeSlotsApi.delete(id, options)
}
