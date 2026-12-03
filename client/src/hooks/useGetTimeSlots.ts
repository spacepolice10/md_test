import { queryOptions, useQuery } from '@tanstack/react-query'
import { getTimeSlots } from '../api/getTimeSlots'
import type { ListTimeSlotsQuery } from '../api/time-slots'

export function getTimeSlotsQueryOptions(params: ListTimeSlotsQuery = {}) {
  return queryOptions({
    queryKey: ['time-slots', { date: params.date }] as const,
    queryFn: ({ queryKey: [, query], signal }) =>
      getTimeSlots(query, { signal }),
  })
}

export function useGetTimeSlots(params: ListTimeSlotsQuery = {}) {
  return useQuery(getTimeSlotsQueryOptions(params))
}
