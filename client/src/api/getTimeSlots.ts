import {
  timeSlotsApi,
  type ListTimeSlotsQuery,
  type TimeSlotRequestOptions,
} from './apis'

export function getTimeSlots(
  params: ListTimeSlotsQuery = {},
  options: TimeSlotRequestOptions = {},
) {
  return timeSlotsApi.list(params, options)
}
