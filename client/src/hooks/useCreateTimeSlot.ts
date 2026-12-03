import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createTimeSlot } from '../api/createTimeSlot'
import { TimeSlotsApiError, type CreateTimeSlotInput } from '../api/time-slots'

export function useCreateTimeSlot() {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (params: CreateTimeSlotInput) => createTimeSlot(params),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['time-slots'] }),
    onError: (error) => {
      if (error instanceof TimeSlotsApiError && error.status === 409) {
        return queryClient.invalidateQueries({ queryKey: ['time-slots'] })
      }
    },
  })

  return {
    ...mutation,
    validationErrors:
      mutation.error instanceof TimeSlotsApiError ? mutation.error.errors : [],
  }
}
