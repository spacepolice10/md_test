import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateTimeSlot } from '../api/updateTimeSlot'
import { TimeSlotsApiError, type UpdateTimeSlotInput } from '../api/time-slots'

export function useUpdateTimeSlot() {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: ({ id, params }: { id: number; params: UpdateTimeSlotInput }) =>
      updateTimeSlot(id, params),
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
