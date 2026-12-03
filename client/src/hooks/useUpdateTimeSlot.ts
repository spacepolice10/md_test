import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateTimeSlot } from '../api/updateTimeSlot'
import { TimeSlotsApiError, type UpdateTimeSlotInput } from '../api/apis'

export const updateTimeSlotMutationKey = ['update-time-slot'] as const

export type UpdateTimeSlotVariables = {
  id: number
  params: UpdateTimeSlotInput
}

export function useUpdateTimeSlot() {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationKey: updateTimeSlotMutationKey,
    mutationFn: ({ id, params }: UpdateTimeSlotVariables) =>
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
