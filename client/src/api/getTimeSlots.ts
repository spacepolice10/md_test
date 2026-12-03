import {
  timeSlotsApi,
  type ListTimeSlotsQuery,
  type TimeSlotRequestOptions,
} from './time-slots'

export function getTimeSlots(
  params: ListTimeSlotsQuery = {},
  options: TimeSlotRequestOptions = {},
) {
  return timeSlotsApi.list(params, options)
}
