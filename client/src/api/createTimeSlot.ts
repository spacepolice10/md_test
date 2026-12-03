import {
  timeSlotsApi,
  type CreateTimeSlotInput,
  type TimeSlotRequestOptions,
} from './time-slots'

export function createTimeSlot(
  params: CreateTimeSlotInput,
  options: TimeSlotRequestOptions = {},
) {
  return timeSlotsApi.create(params, options)
}
