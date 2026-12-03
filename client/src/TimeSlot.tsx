import { Link, type To } from 'react-router'
import type { TimeSlot as TimeSlotData } from './api/time-slots'

interface TimeSlotProps {
  slot: TimeSlotData
  to: To
}

export default function TimeSlot({ slot, to }: TimeSlotProps) {
  return (
    <Link
      tabIndex={0}
      to={to}
      className="flex min-h-11 w-full cursor-pointer flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-md border border-gray-300 bg-blue-50 px-3 py-2 text-blue-700 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-blue-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-blue-100"
      aria-label={`Edit ${slot.name || 'appointment'}, ${slot.starts.slice(0, 5)} to ${slot.ends.slice(0, 5)}`}
      aria-haspopup="dialog"
    >
      {slot.name && (
        <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
          {slot.name}
        </span>
      )}
      <span className="flex shrink-0 items-center gap-1">
        <time dateTime={slot.starts}>{slot.starts.slice(0, 5)}</time>
        <span aria-hidden="true">–</span>
        <span className="sr-only">to</span>
        <time dateTime={slot.ends}>{slot.ends.slice(0, 5)}</time>
      </span>
    </Link>
  )
}
