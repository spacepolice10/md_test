import { CaretDownIcon } from '@phosphor-icons/react'
import { useId, useState } from 'react'
import CalendarGrid from './CalendarGrid'

export default function MobileDatePicker() {
  const [expanded, setExpanded] = useState(false)
  const titleId = useId()
  const datesId = useId()

  return (
    <div className="fixed inset-s-4 inset-e-4 inset-be-picker-bottom z-10 mx-auto max-w-lg">
      <div className="pointer-events-none absolute inset-s-0 inset-e-0 inset-be-full mbe-2 flex justify-center">
        <button
          type="button"
          className="pointer-events-auto grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-full border border-gray-200 bg-white text-gray-500 shadow-md transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:bg-gray-200 active:text-gray-900 pointer-fine:hover:bg-gray-100 pointer-fine:hover:text-gray-700"
          aria-label={expanded ? 'Collapse calendar' : 'Expand calendar'}
          aria-expanded={expanded}
          aria-controls={datesId}
          onClick={() => setExpanded((previous) => !previous)}
        >
          <CaretDownIcon
            className={`size-4 ${expanded ? '' : 'rotate-180'}`}
            aria-hidden="true"
            focusable="false"
          />
        </button>
      </div>
      <section
        className="max-h-picker-available overflow-y-auto overscroll-contain rounded-xl border border-picker-border bg-white p-3 shadow-picker"
        aria-labelledby={titleId}
      >
        <h2 id={titleId} className="sr-only">
          Calendar
        </h2>
        <CalendarGrid
          id={datesId}
          showMonth={expanded}
          onSelect={() => setExpanded(false)}
        />
      </section>
    </div>
  )
}
