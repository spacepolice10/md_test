import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, test } from 'node:test'
import { transformWithOxc } from 'vite'

// Use the app's existing transformer so tests need no additional dependencies.
const modules = new Map()
async function moduleUrl(path) {
  if (modules.has(path)) return modules.get(path)
  const { code } = await transformWithOxc(
    await readFile(new URL(path), 'utf8'),
    path,
  )
  let output = code
  for (const match of code.matchAll(/from "(\.\/[^"\n]+)"/g)) {
    const dependency = new URL(`${match[1]}.ts`, path)
    output = output.replace(
      match[0],
      `from "${await moduleUrl(dependency.href)}"`,
    )
  }
  const url = `data:text/javascript;base64,${Buffer.from(output).toString('base64')}`
  modules.set(path, url)
  return url
}
const source = (name) =>
  new URL(`../src/utils/${name}.ts`, import.meta.url).href
const { placementAtPointer, placementError, periodsOverlap } = await import(
  await moduleUrl(source('timelineCollision'))
)
const { attachTimelineDrag } = await import(
  await moduleUrl(source('timelineDrag'))
)
const slot = {
  id: 1,
  date: '2026-12-04',
  starts: '09:00',
  ends: '10:00',
  name: 'Planning',
}
const other = { ...slot, id: 2, starts: '11:00', ends: '12:00' }

test('collision checks allow touching edges and ignore self and other dates', () => {
  assert.equal(
    periodsOverlap({ start: 540, end: 600 }, { start: 600, end: 660 }),
    false,
  )
  assert.equal(placementError(slot, { start: 570, end: 630 }, [slot]), null)
  assert.equal(
    placementError(slot, { start: 600, end: 660 }, [slot, other]),
    null,
  )
  assert.equal(
    placementError(slot, { start: 660, end: 720 }, [
      { ...other, date: '2026-12-05' },
    ]),
    null,
  )
})

test('collision checks reject partial overlap, containment, hours and duration changes', () => {
  for (const period of [
    { start: 630, end: 690 },
    { start: 660, end: 720 },
    { start: 690, end: 750 },
  ]) {
    assert.match(placementError(slot, period, [other]), /overlaps/)
  }
  for (const period of [
    { start: 510, end: 570 },
    { start: 1050, end: 1110 },
    { start: NaN, end: NaN },
  ]) {
    assert.match(placementError(slot, period, []), /09:00/)
  }
  assert.match(placementError(slot, { start: 600, end: 630 }, []), /duration/)
})

test('pointer placement preserves the grab offset and duration while snapping', () => {
  assert.deepEqual(placementAtPointer(400, 100, 1080, 30, 60), {
    start: 660,
    end: 720,
  })
  assert.deepEqual(placementAtPointer(425, 100, 1080, 30, 60), {
    start: 660,
    end: 720,
  })
  assert.deepEqual(placementAtPointer(432, 100, 1080, 30, 60), {
    start: 690,
    end: 750,
  })
})

// Minimal native-event surface: verify the handler without mounting React or a browser.
class ElementStub {
  dataset = {}
  style = {}
  hidden = true
  textContent = ''
  parent = null
  attrs = {}
  bounds = { top: 100, bottom: 220, left: 64, right: 500, height: 120 }
  getBoundingClientRect() {
    return this.bounds
  }
  getAttribute(name) {
    return this.attrs[name] ?? null
  }
  closest(selector) {
    const key = {
      '[data-time-slot-id]': 'timeSlotId',
      '[data-resize-handle]': 'resizeHandle',
      '[data-moving]': 'moving',
    }[selector]
    return key in this.dataset ? this : this.parent?.closest(selector)
  }
}
const previous = {
  Element: globalThis.Element,
  Node: globalThis.Node,
  window: globalThis.window,
}
globalThis.Element = ElementStub
globalThis.Node = ElementStub
globalThis.window = { matchMedia: () => ({ matches: true }) }
after(() => Object.assign(globalThis, previous))

function fixture(onMove = async () => {}, slots = [slot, other]) {
  const timeline = new ElementStub()
  timeline.bounds = {
    top: 100,
    bottom: 1180,
    height: 1080,
    left: 0,
    right: 500,
  }
  const card = new ElementStub()
  card.dataset.timeSlotId = '1'
  card.parent = timeline
  const preview = new ElementStub(),
    status = new ElementStub()
  const listeners = new Map(),
    errors = [],
    moves = []
  timeline.querySelector = (selector) =>
    selector === '[data-drop-preview]' ? preview : status
  timeline.querySelectorAll = () =>
    [card].filter((item) => 'saving' in item.dataset)
  timeline.contains = (node) => node === timeline || node.parent === timeline
  timeline.addEventListener = (name, handler) => listeners.set(name, handler)
  timeline.removeEventListener = (name) => listeners.delete(name)
  const cleanup = attachTimelineDrag(timeline, {
    slots,
    onError: (message) => errors.push(message),
    onMove: async (...args) => {
      moves.push(args)
      await onMove(...args)
    },
  })
  const transfer = { setData() {}, setDragImage() {} }
  function emit(name, y = 160, target = card, x = 100) {
    let prevented = false
    listeners.get(name)?.({
      target,
      clientY: y,
      clientX: x,
      dataTransfer: transfer,
      relatedTarget: null,
      preventDefault() {
        prevented = true
      },
    })
    return prevented
  }
  return {
    timeline,
    card,
    preview,
    status,
    errors,
    moves,
    listeners,
    cleanup,
    emit,
  }
}
const settle = () => new Promise((resolve) => setImmediate(resolve))

test('valid native drop saves once, preserves duration and clears transient DOM', async () => {
  const f = fixture()
  f.emit('dragstart')
  f.emit('dragover', 520) // 12:00, preserving the 30-minute grab offset
  assert.equal(f.preview.dataset.valid, 'true')
  assert.equal(f.moves.length, 0)
  f.emit('drop', 520)
  f.emit('drop', 520)
  assert.equal(f.moves.length, 1)
  assert.deepEqual(f.moves[0][1], { start: 720, end: 780 })
  assert.equal(f.preview.hidden, true)
  await settle()
  assert.equal(f.timeline.dataset.moving, undefined)
  assert.equal(f.card.dataset.saving, undefined)
  f.cleanup()
  assert.equal(f.listeners.size, 0)
})

test('collision, gutter and out-of-bounds drops never save', () => {
  for (const [y, x] of [
    [400, 100],
    [520, 20],
    [1180, 100],
  ]) {
    const f = fixture()
    f.emit('dragstart')
    f.emit('dragover', y, f.card, x)
    assert.equal(f.preview.dataset.valid, 'false')
    f.emit('drop', y, f.card, x)
    assert.equal(f.moves.length, 0)
    assert.equal(f.errors.length, 1)
    f.cleanup()
  }
})

test('cancellation, unchanged positions and foreign drags never save', () => {
  const f = fixture()
  f.emit('dragover', 520)
  assert.equal(f.preview.hidden, true)
  f.emit('dragstart')
  f.emit('dragover', 520)
  f.emit('dragend')
  assert.equal(f.card.dataset.dragging, undefined)
  assert.equal(f.preview.hidden, true)
  f.emit('drop', 520)
  f.emit('dragstart')
  f.emit('drop')
  assert.equal(f.moves.length, 0)
  f.cleanup()
})

test('failed saves leave the original position and report the server error', async () => {
  const f = fixture(async () => {
    throw new Error('Conflict')
  })
  f.emit('dragstart')
  f.emit('drop', 520)
  await settle()
  assert.match(f.errors[0], /Could not move Planning.*Conflict/)
  assert.deepEqual(f.card.style, {})
  assert.equal(f.timeline.dataset.moving, undefined)
  f.cleanup()
})

test('busy appointments and resize handles cannot start a native move', () => {
  const f = fixture()
  f.card.attrs['aria-busy'] = 'true'
  assert.equal(f.emit('dragstart'), true)
  f.card.attrs['aria-busy'] = 'false'
  const handle = new ElementStub()
  handle.parent = f.card
  handle.dataset.resizeHandle = ''
  assert.equal(f.emit('dragstart', 160, handle), true)
  f.emit('drop', 520)
  assert.equal(f.moves.length, 0)
  f.cleanup()
})

test('drop checks collisions again rather than trusting the last preview', () => {
  const slots = [slot]
  const f = fixture(async () => {}, slots)
  f.emit('dragstart')
  f.emit('dragover', 520)
  assert.equal(f.preview.dataset.valid, 'true')
  slots.push({ ...other, starts: '12:00', ends: '13:00' })
  f.emit('drop', 520)
  assert.equal(f.moves.length, 0)
  assert.match(f.errors[0], /overlaps/)
  f.cleanup()
})

test('a pending save blocks another move and cleanup handles a late response', async () => {
  let finish
  const f = fixture(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  f.emit('dragstart')
  f.emit('drop', 520)
  assert.equal(f.emit('dragstart'), true)
  f.emit('drop', 700)
  assert.equal(f.moves.length, 1)
  f.cleanup()
  assert.equal(f.timeline.dataset.moving, undefined)
  assert.equal(f.card.dataset.saving, undefined)
  finish()
  await settle()
  assert.equal(f.errors.length, 0)
  assert.equal(f.listeners.size, 0)
})
