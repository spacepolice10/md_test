import { useSyncExternalStore } from 'react'
import DesktopDatePicker from './DesktopDatePicker'
import MobileDatePicker from './MobileDatePicker'

const desktopQuery = '(hover: hover) and (pointer: fine)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia(desktopQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function getSnapshot() {
  return window.matchMedia(desktopQuery).matches
}

export default function DatePicker() {
  const desktop = useSyncExternalStore(subscribe, getSnapshot, () => false)
  return desktop ? <DesktopDatePicker /> : <MobileDatePicker />
}
