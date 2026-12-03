import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useMutationState } from '@tanstack/react-query'
import { Link } from 'react-router'
import type { TimeSlot } from './api/apis'
import {
  updateTimeSlotMutationKey,
  useUpdateTimeSlot,
  type UpdateTimeSlotVariables,
} from './hooks/useUpdateTimeSlot'
import {
  DAY_START,
  DAY_END,
  SLOT_MINUTES,
  resizeEnd,
  toMinutes,
  toTime,
} from './utils/timelineTime'

const focusClasses =
  'focus-visible:z-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700'

interface TimelineTimeSlotProps {
  slot: TimeSlot
  limit: number
  onError: (message: string | null) => void
}

export default function TimelineTimeSlot({
  slot,
  limit,
  onError,
}: TimelineTimeSlotProps) {
  const update = useUpdateTimeSlot()
  const saves = useMutationState({
    filters: { mutationKey: updateTimeSlotMutationKey, status: 'success' },
    select: (mutation) => ({
      id: (mutation.state.variables as UpdateTimeSlotVariables | undefined)?.id,
      at: mutation.state.submittedAt,
    }),
  })
  // Ignore updates that succeeded before this booking was shown.
  const [seenAt] = useState(
    () => saves.findLast((save) => save.id === slot.id)?.at ?? 0,
  )
  const saved = saves.findLast(
    (save) => save.id === slot.id && save.at > seenAt,
  )
  const start = toMinutes(slot.starts)
  const end = toMinutes(slot.ends)
  const [preview, setPreview] = useState<number | null>(null)
  const gesture = useRef<{
    pointerId: number
    y: number
    end: number
    scale: number
    next: number
  } | null>(null)
  const displayedEnd = preview ?? end
  const maxEnd = resizeEnd(start, limit, limit)

  function save(next: number) {
    if (next === end) {
      setPreview(null)
      return
    }
    setPreview(next)
    update.mutate(
      { id: slot.id, params: { ends: toTime(next) } },
      {
        onSettled: () => setPreview(null),
        onError: (error) =>
          onError(
            `Could not resize ${slot.name || 'appointment'}. ${error.message}`,
          ),
      },
    )
  }

  function beginResize(event: PointerEvent<HTMLButtonElement>) {
    if (
      update.isPending ||
      !!event.currentTarget.closest('[data-moving]') ||
      !event.isPrimary ||
      event.button !== 0 ||
      event.pointerType === 'touch' ||
      !window.matchMedia('(pointer: fine)').matches
    )
      return
    const height =
      event.currentTarget.parentElement!.getBoundingClientRect().height
    // Keep the resize gesture from starting the ancestor's native move drag.
    event.preventDefault()
    event.currentTarget.focus()
    event.currentTarget.setPointerCapture(event.pointerId)
    gesture.current = {
      pointerId: event.pointerId,
      y: event.clientY,
      end,
      scale: height / (end - start),
      next: end,
    }
    onError(null)
    update.reset()
  }

  function moveResize(event: PointerEvent<HTMLButtonElement>) {
    const drag = gesture.current
    if (!drag || drag.pointerId !== event.pointerId) return
    drag.next = resizeEnd(
      start,
      drag.end + (event.clientY - drag.y) / drag.scale,
      limit,
    )
    setPreview(drag.next)
  }

  function finishResize(event: PointerEvent<HTMLButtonElement>) {
    const drag = gesture.current
    if (!drag || drag.pointerId !== event.pointerId) return
    gesture.current = null
    save(drag.next)
  }

  function keyboardResize(event: KeyboardEvent<HTMLButtonElement>) {
    const delta = {
      ArrowDown: SLOT_MINUTES,
      ArrowRight: SLOT_MINUTES,
      ArrowUp: -SLOT_MINUTES,
      ArrowLeft: -SLOT_MINUTES,
    }[event.key]
    if (delta === undefined && event.key !== 'Home' && event.key !== 'End')
      return
    event.preventDefault()
    if (update.isPending || event.currentTarget.closest('[data-moving]')) return
    onError(null)
    update.reset()
    save(
      resizeEnd(
        start,
        event.key === 'Home'
          ? start + SLOT_MINUTES
          : event.key === 'End'
            ? maxEnd
            : end + (delta ?? 0),
        limit,
      ),
    )
  }

  return (
    <article
      draggable={!update.isPending}
      data-time-slot-id={slot.id}
      className="absolute inset-s-16 inset-e-0 rounded-lg bg-blue-50 focus-within:z-2 data-[dragging=true]:opacity-40 data-[saving=true]:opacity-60 pointer-fine:cursor-grab"
      aria-busy={update.isPending}
      style={{
        insetBlockStart: `${((start - DAY_START) / (DAY_END - DAY_START)) * 100}%`,
        blockSize: `${((displayedEnd - start) / (DAY_END - DAY_START)) * 100}%`,
      }}
    >
      <Link
        draggable={false}
        tabIndex={0}
        className={`flex h-full min-w-0 flex-col justify-center gap-0.5 rounded-lg px-3 py-1 text-sm text-link active:bg-blue-100 active:text-link-active pointer-fine:pe-16 pointer-fine:hover:bg-blue-100 ${focusClasses}`}
        to={`/calendar/timeline/edit?${new URLSearchParams({ date: slot.date, id: String(slot.id) })}`}
        aria-haspopup="dialog"
        aria-label={`Edit ${slot.name || 'appointment'}, ${toTime(start)} to ${toTime(displayedEnd)}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <strong className="min-w-0 overflow-clip text-ellipsis whitespace-nowrap">
            {slot.name || 'Appointment'}
          </strong>
          {saved && (
            <span
              key={saved.at}
              role="status"
              className="ms-auto shrink-0 animate-saved rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800"
            >
              Saved
            </span>
          )}
        </span>
        <span className="text-booking-meta tabular-nums">
          {toTime(start)}–{toTime(displayedEnd)} · {displayedEnd - start} min
          {update.isPending ? ' · Saving…' : ''}
        </span>
      </Link>
      <button
        className={`absolute inset-e-2 inset-be-2 hidden min-h-11 min-w-11 cursor-ns-resize touch-none place-items-center rounded-md text-blue-700 active:bg-blue-200 disabled:cursor-wait disabled:opacity-50 pointer-fine:grid pointer-fine:hover:bg-blue-100 ${focusClasses}`}
        type="button"
        draggable={false}
        data-resize-handle
        role="slider"
        aria-label={`Duration of ${slot.name || 'appointment'}`}
        aria-valuemin={30}
        aria-valuemax={maxEnd - start}
        aria-valuenow={displayedEnd - start}
        aria-valuetext={`${displayedEnd - start} minutes, ends at ${toTime(displayedEnd)}`}
        aria-orientation="vertical"
        disabled={update.isPending}
        onKeyDown={keyboardResize}
        onPointerDown={beginResize}
        onPointerMove={moveResize}
        onPointerUp={finishResize}
        onPointerCancel={() => {
          gesture.current = null
          setPreview(null)
        }}
        onLostPointerCapture={() => {
          if (gesture.current) {
            gesture.current = null
            setPreview(null)
          }
        }}
      >
        <span aria-hidden="true">↕</span>
      </button>
    </article>
  )
}
