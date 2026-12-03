/** Rails date (YYYY-MM-DD). Kept as a string to avoid browser timezone conversion. */
export type SlotDate = string
/** HH:mm for input; Rails returns HH:mm:ss. */
export type SlotTime = string

export interface TimeSlot {
  id: number
  name: string | null
  date: SlotDate
  starts: SlotTime
  ends: SlotTime
  /** Computed by Rails, in seconds. */
  duration: number
}

export interface CreateTimeSlotInput {
  name?: string | null
  date: SlotDate
  starts: SlotTime
  ends: SlotTime
}

/** PATCH accepts only the fields being changed. */
export type UpdateTimeSlotInput = Partial<CreateTimeSlotInput>
export interface CreateTimeSlotRequest {
  time_slot: CreateTimeSlotInput
}
export interface UpdateTimeSlotRequest {
  time_slot: UpdateTimeSlotInput
}
export interface ListTimeSlotsQuery {
  date?: SlotDate
}

export type TimeSlotErrorCode =
  | 'blank'
  | 'outside_working_hours'
  | 'not_after_starts'
  | 'duration_too_short'
  | 'duration_too_long'
  | 'date_in_past'
  | 'time_in_past'
  | 'overlap'
  | 'invalid_date'
  | 'not_found'
  | 'parameter_missing'
  | 'invalid_json'

export interface TimeSlotApiError {
  field: 'name' | 'date' | 'starts' | 'ends' | 'base' | 'id' | 'time_slot'
  code: TimeSlotErrorCode
  message: string
}

export interface TimeSlotErrorResponse {
  errors: TimeSlotApiError[]
}
export interface TimeSlotRequestOptions {
  signal?: AbortSignal
}

/** Non-2xx HTTP response. Network failures and cancellation retain native fetch errors. */
export class TimeSlotsApiError extends Error {
  readonly status: number
  readonly errors: TimeSlotApiError[]

  constructor(status: number, errors: TimeSlotApiError[] = []) {
    super(
      errors.map((error) => error.message).join('; ') ||
        `Request failed (HTTP ${status})`,
    )
    this.name = 'TimeSlotsApiError'
    this.status = status
    this.errors = errors
  }
}

function isErrorResponse(value: unknown): value is TimeSlotErrorResponse {
  if (typeof value !== 'object' || value === null || !('errors' in value))
    return false
  return (
    Array.isArray(value.errors) &&
    value.errors.every(
      (error: unknown) =>
        typeof error === 'object' &&
        error !== null &&
        'field' in error &&
        typeof error.field === 'string' &&
        'code' in error &&
        typeof error.code === 'string' &&
        'message' in error &&
        typeof error.message === 'string',
    )
  )
}

/** Same-origin by default; set only an API origin or path prefix here. */
export const BASE_URL = ''

/** Build a shared transport; each caller supplies its resource path and method. */
export function createApi(baseUrl = BASE_URL) {
  const prefix = baseUrl.replace(/\/+$/, '')

  return async function request<T>(
    path: string,
    init: RequestInit,
  ): Promise<T> {
    const headers = new Headers(init.headers)
    if (!headers.has('Accept')) headers.set('Accept', 'application/json')
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
    const response = await fetch(`${prefix}/${path.replace(/^\/+/, '')}`, {
      ...init,
      headers,
    })
    if (!response.ok) {
      // A proxy or unavailable server can return HTML or an empty error body.
      const body: unknown = await response.json().catch(() => null)
      throw new TimeSlotsApiError(
        response.status,
        isErrorResponse(body) ? body.errors : [],
      )
    }
    // DELETE responds with 204 and must not be parsed as JSON.
    if (response.status === 204) return undefined as T
    return response.json() as Promise<T>
  }
}

export function createTimeSlotsApi(baseUrl = BASE_URL) {
  const request = createApi(baseUrl)

  return {
    list(
      query: ListTimeSlotsQuery = {},
      options: TimeSlotRequestOptions = {},
    ): Promise<TimeSlot[]> {
      const search = new URLSearchParams()
      if (query.date !== undefined) search.set('date', query.date)
      return request<TimeSlot[]>(
        `/time_slots${search.size ? `?${search}` : ''}`,
        {
          method: 'GET',
          signal: options.signal,
        },
      )
    },
    get(id: number, options: TimeSlotRequestOptions = {}): Promise<TimeSlot> {
      return request<TimeSlot>(`/time_slots/${encodeURIComponent(id)}`, {
        method: 'GET',
        signal: options.signal,
      })
    },
    create(
      input: CreateTimeSlotInput,
      options: TimeSlotRequestOptions = {},
    ): Promise<TimeSlot> {
      const body: CreateTimeSlotRequest = { time_slot: input }
      return request<TimeSlot>('/time_slots', {
        method: 'POST',
        body: JSON.stringify(body),
        signal: options.signal,
      })
    },
    update(
      id: number,
      input: UpdateTimeSlotInput,
      options: TimeSlotRequestOptions = {},
    ): Promise<TimeSlot> {
      const body: UpdateTimeSlotRequest = { time_slot: input }
      return request<TimeSlot>(`/time_slots/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
        signal: options.signal,
      })
    },
    delete(id: number, options: TimeSlotRequestOptions = {}): Promise<void> {
      return request<void>(`/time_slots/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        signal: options.signal,
      })
    },
  }
}

export const timeSlotsApi = createTimeSlotsApi()
