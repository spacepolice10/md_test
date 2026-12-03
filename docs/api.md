# API reference

## Time slots API

CRUD endpoints: `GET /time_slots`, `GET /time_slots/:id`, `POST /time_slots`,
`PATCH /time_slots/:id` (also PUT), and `DELETE /time_slots/:id`.
Filter the list with `GET /time_slots?date=2026-12-04`.

Create/update body:

```json
{
  "time_slot": {
    "date": "2026-12-04",
    "starts": "10:00",
    "ends": "12:00",
    "name": "Planning"
  }
}
```

Responses include `id`, `name`, `date`, `starts`, `ends`, and computed `duration` in seconds.
`name` is optional on create/update and returned as a string or `null`.
Send `name: null` to clear it; omitting it on update preserves the current value.
Times are serialized as `HH:mm:ss`. Duration is not stored or writable.
`date` is required to distinguish days for overlap and past-time checks.
Past-time checks use `Time.current` in the Rails application timezone (currently UTC);
user-specific timezone handling is deferred.

Validation errors use HTTP 422; overlaps use HTTP 409. All validation errors are returned:

```json
{
  "errors": [
    {
      "field": "base",
      "code": "overlap",
      "message": "Time slot overlaps an existing time slot on the selected date"
    }
  ]
}
```

Codes: `blank`, `outside_working_hours`, `not_after_starts`,
`duration_too_short`, `duration_too_long`, `date_in_past`, `time_in_past`, `overlap`.
Missing parameters and invalid date filters return HTTP 400; missing records return HTTP 404,
using the same error structure.


## TypeScript API client

`client/src/api/apis.ts` exports the controller contracts, `timeSlotsApi`,
and `TimeSlotsApiError`. Dates stay `YYYY-MM-DD` strings; response times are
`HH:mm:ss`, and duration is in seconds. Create/update helpers wrap inputs in
Rails' `time_slot` envelope automatically.

```typescript
import { timeSlotsApi, TimeSlotsApiError } from './api/apis'

try {
  const slots = await timeSlotsApi.list({ date: '2026-12-04' })
  const slot = await timeSlotsApi.create({
    date: '2026-12-04', starts: '10:00', ends: '11:00',
  })
  await timeSlotsApi.update(slot.id, { ends: '11:30' })
  await timeSlotsApi.delete(slot.id)
} catch (error) {
  if (error instanceof TimeSlotsApiError) {
    console.error(error.status, error.errors)
  } else {
    throw error
  }
}
```

All helpers accept an optional final `{ signal }` for cancellation.
`BASE_URL` declares the default API origin or path prefix separately from resource paths.
`createApi(baseUrl)` builds the shared request transport. Each time-slot operation explicitly
declares its `/time_slots` path and HTTP method; `createTimeSlotsApi(baseUrl)` creates
a typed time-slot client with another origin or prefix.
Production hosting should proxy `/time_slots` to Rails, or configure an API base
URL and allow the frontend origin in the server's CORS configuration.
Non-JSON HTTP failures throw `TimeSlotsApiError` with an empty errors array;
network failures and aborts retain native fetch errors.
