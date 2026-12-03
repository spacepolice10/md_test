import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteTimeSlot } from '../api/deleteTimeSlot'
import { TimeSlotsApiError } from '../api/time-slots'

export function useDeleteTimeSlot() {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: (id: number) => deleteTimeSlot(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['time-slots'] }),
  })

  return {
    ...mutation,
    validationErrors:
      mutation.error instanceof TimeSlotsApiError ? mutation.error.errors : [],
  }
}
