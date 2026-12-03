# Rails API + React

- `server`: official Rails API-only scaffold (`rails new server --api`), SQLite.
- `client`: Vite React + TypeScript, Tailwind CSS v4 via the official Vite plugin, and React Router routes at `/`, `/about`, and `/calendar`.

The `/calendar` route renders the full-page schedule with a floating `DatePicker` at the bottom.
On touch devices, the picker defaults to one week; its upward chevron expands the month and month switcher.
Selecting a date collapses it back to the week. Desktop uses a compact, expanded month picker in the bottom corner.
A shortcut beside the timeline shows tomorrow’s booking count and opens that day.

The calendar reads the selected date from `/calendar?date=YYYY-MM-DD`.
Missing or invalid dates default to today and show the current month. Day selection
and the month switcher update the URL, so browser back/forward restores the selection.
Month switching preserves the day when possible and clamps it to the last day of shorter months.
Appointment dialogs use `/calendar/create?date=YYYY-MM-DD` and
`/calendar/edit?date=YYYY-MM-DD&id=ID`. Edit links load the appointment by ID,
so dialogs also work when opened directly or refreshed. Closing a dialog returns
to the calendar and preserves its selected date.

The schedule defaults to `TimelineSchedule`, with a List/Timeline switch stored in
`?view=list|timeline`. The timeline shows 30-minute segments from 09:00 to 18:00 UTC.
Tap an empty segment to open the creation dialog with `starts` and `ends` in the URL;
these times remain editable. Tap an appointment to edit it. Drag its ↕ handle, or
focus the handle and use arrow keys (Home/End for the limits), to save a duration
in 30-minute increments, bounded by 30 minutes, two hours, the next appointment,
and closing time. Noon is marked by a label and Phosphor sun icon. Drag resizing is disabled for
coarse pointers; tap an appointment to edit its time instead. Failed saves restore the original duration and show an error.

Drag an appointment body with a mouse or trackpad to move it to another time on the same day.
Native HTML drag-and-drop preserves its duration and snaps to 30-minute start times.
A blue/red preview indicates valid placements or collisions. Drops outside working hours or
over other appointments are rejected; server failures leave the original booking in place.
Drag handlers and pure collision checks live separately in `timelineDrag.ts` and
`timelineCollision.ts`; drag-over previews do not update React state.
Touch and keyboard users can continue to edit times through the appointment dialog.
Run `npm test` in `client` for placement and native drag-handler checks.

## Development

Use Ruby 4.0.10 and Node 22.12+ (or a newer supported Node release).

Install dependencies and prepare the database once:

```sh
cd server
bundle install
bin/rails db:prepare
cd ../client
npm install
cd ..
```

Install dependencies, prepare the database, and start both apps in one command:

```sh
bin/setup-and-dev
```

For subsequent runs, start both apps without reinstalling dependencies:

```sh
bin/dev
```

Both apps listen on `0.0.0.0`. The launcher prints a network URL such as
`http://192.168.1.20:5173`; open it from another device on the same Wi-Fi.
API requests are proxied through Vite, so the browser uses that same address.
Allow incoming connections if your OS firewall prompts. Guest Wi-Fi/client isolation
can prevent devices from reaching each other.

Press Ctrl+C to stop both apps. If either app exits, the script stops the other
and returns the exiting app's status. The script also works from other directories.

Rails runs at http://localhost:3000. Its built-in health endpoint is `/up`.
Vite runs at http://localhost:5173. Vite proxies `/time_slots` requests to Rails at `http://localhost:3000` during development.
If Ruby is managed by mise, run the setup commands, `bin/setup-and-dev`, and `bin/dev` through `mise exec --`.

## Checks

```sh
cd server
bin/rails test
```

```sh
cd client
npm run format:check
npm run lint
npm test
npm run build
```

When deploying the client, configure the static host to serve `index.html` for unknown paths so React Router's URLs work on refresh.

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

`client/src/api/time-slots.ts` exports the controller contracts, `timeSlotsApi`,
and `TimeSlotsApiError`. Dates stay `YYYY-MM-DD` strings; response times are
`HH:mm:ss`, and duration is in seconds. Create/update helpers wrap inputs in
Rails' `time_slot` envelope automatically.

```typescript
import { timeSlotsApi, TimeSlotsApiError } from './api/time-slots'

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
`createTimeSlotsApi(baseUrl)` configures another API origin or path prefix.
Production hosting should proxy `/time_slots` to Rails, or configure an API base
URL and allow the frontend origin in the server's CORS configuration.
Non-JSON HTTP failures throw `TimeSlotsApiError` with an empty errors array;
network failures and aborts retain native fetch errors.
