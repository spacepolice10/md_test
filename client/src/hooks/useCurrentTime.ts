import { useEffect, useState } from 'react'

/** Refresh booking availability on minute boundaries and when returning to the page. */
export function useCurrentTime() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>
    function refresh() {
      clearTimeout(timeout)
      setNow(new Date())
      schedule()
    }
    function schedule() {
      timeout = setTimeout(refresh, 60_000 - (Date.now() % 60_000) + 1)
    }
    schedule()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(timeout)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return now
}
