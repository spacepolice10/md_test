import {
  timeSlotsApi,
  type CreateTimeSlotInput,
  type TimeSlotRequestOptions,
} from './apis'

export function createTimeSlot(
  params: CreateTimeSlotInput,
  options: TimeSlotRequestOptions = {},
) {
  return timeSlotsApi.create(params, options)
}
