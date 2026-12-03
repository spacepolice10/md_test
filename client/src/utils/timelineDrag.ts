import type { TimeSlot } from '../api/apis'
import {
  DAY_END,
  DAY_START,
  earliestBookingMinute,
  toMinutes,
  toTime,
} from './timelineTime'
import {
  placementAtPointer,
  placementError,
  type TimelinePeriod,
} from './timelineCollision'

interface TimelineDragOptions {
  slots: readonly TimeSlot[]
  onMove: (slot: TimeSlot, period: TimelinePeriod) => Promise<unknown>
  onError: (message: string) => void
}

/** Native event delegation; drag previews and transient state never enter React state. */
export function attachTimelineDrag(
  timeline: HTMLElement,
  options: TimelineDragOptions,
) {
  const preview = timeline.querySelector<HTMLElement>('[data-drop-preview]')!
  const status = timeline.querySelector<HTMLElement>('[data-drag-status]')!
  let active: {
    slot: TimeSlot
    element: HTMLElement
    grabOffset: number
  } | null = null
  let saving = false
  let disposed = false

  function clearDrag() {
    if (active) delete active.element.dataset.dragging
    active = null
    preview.hidden = true
  }

  function candidate(event: DragEvent) {
    if (!active) return null
    const bounds = timeline.getBoundingClientRect()
    const period = placementAtPointer(
      event.clientY,
      bounds.top,
      bounds.height,
      active.grabOffset,
      toMinutes(active.slot.ends) - toMinutes(active.slot.starts),
    )
    // Match the appointment lane, excluding the time labels.
    const lane = active.element.getBoundingClientRect()
    const outside =
      event.clientX < lane.left ||
      event.clientX > lane.right ||
      event.clientY < bounds.top ||
      event.clientY >= bounds.bottom
    return {
      period,
      error: outside
        ? 'Drop inside the schedule.'
        : placementError(
            active.slot,
            period,
            options.slots,
            earliestBookingMinute(active.slot.date, new Date()),
          ),
    }
  }

  function start(event: DragEvent) {
    const target = event.target instanceof Element ? event.target : null
    const element = target?.closest<HTMLElement>('[data-time-slot-id]')
    const slot = options.slots.find(
      (item) => String(item.id) === element?.dataset.timeSlotId,
    )
    if (!element || !slot || !timeline.contains(element)) return
    if (
      saving ||
      element.getAttribute('aria-busy') === 'true' ||
      target?.closest('[data-resize-handle]') ||
      !event.dataTransfer ||
      !window.matchMedia('(pointer: fine)').matches
    ) {
      event.preventDefault()
      return
    }
    const bounds = timeline.getBoundingClientRect()
    active = {
      slot,
      element,
      grabOffset:
        ((event.clientY - element.getBoundingClientRect().top) /
          bounds.height) *
        (DAY_END - DAY_START),
    }
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData(
      'application/x-calendar-booking',
      String(slot.id),
    )
    event.dataTransfer.setDragImage(
      element,
      event.clientX - element.getBoundingClientRect().left,
      event.clientY - element.getBoundingClientRect().top,
    )
    element.dataset.dragging = 'true'
    status.textContent = ''
  }

  function over(event: DragEvent) {
    const next = candidate(event)
    if (!next) return
    event.preventDefault()
    if (event.dataTransfer)
      event.dataTransfer.dropEffect = next.error ? 'none' : 'move'
    preview.hidden = false
    preview.dataset.valid = String(!next.error)
    // Clip the preview to working hours even when the proposed placement is invalid.
    const start = Math.max(DAY_START, Math.min(DAY_END, next.period.start))
    const end = Math.max(start, Math.min(DAY_END, next.period.end))
    preview.style.insetBlockStart = `${((start - DAY_START) / (DAY_END - DAY_START)) * 100}%`
    preview.style.blockSize = `${((end - start) / (DAY_END - DAY_START)) * 100}%`
    preview.textContent =
      next.error ?? `${toTime(next.period.start)}–${toTime(next.period.end)}`
  }

  function leave(event: DragEvent) {
    if (
      !(event.relatedTarget instanceof Node) ||
      !timeline.contains(event.relatedTarget)
    )
      preview.hidden = true
  }

  function drop(event: DragEvent) {
    if (!active) return
    event.preventDefault()
    const next = candidate(event)
    const { slot, element } = active
    clearDrag()
    if (!next) return
    if (next.error) {
      options.onError(next.error)
      return
    }
    if (next.period.start === toMinutes(slot.starts)) return
    saving = true
    timeline.dataset.moving = 'true'
    element.dataset.saving = 'true'
    status.textContent = 'Moving appointment…'
    void (async () => {
      try {
        await options.onMove(slot, next.period)
        if (!disposed)
          status.textContent = `Appointment moved to ${toTime(next.period.start)}–${toTime(next.period.end)}.`
      } catch (error) {
        if (!disposed) {
          status.textContent = ''
          options.onError(
            `Could not move ${slot.name || 'appointment'}. ${error instanceof Error ? error.message : 'Please try again.'}`,
          )
        }
      } finally {
        saving = false
        delete element.dataset.saving
        if (!disposed) delete timeline.dataset.moving
      }
    })()
  }

  timeline.addEventListener('dragstart', start)
  timeline.addEventListener('dragover', over)
  timeline.addEventListener('dragleave', leave)
  timeline.addEventListener('drop', drop)
  timeline.addEventListener('dragend', clearDrag)
  return () => {
    disposed = true
    clearDrag()
    delete timeline.dataset.moving
    timeline
      .querySelectorAll<HTMLElement>('[data-saving]')
      .forEach((element) => delete element.dataset.saving)
    timeline.removeEventListener('dragstart', start)
    timeline.removeEventListener('dragover', over)
    timeline.removeEventListener('dragleave', leave)
    timeline.removeEventListener('drop', drop)
    timeline.removeEventListener('dragend', clearDrag)
  }
}
