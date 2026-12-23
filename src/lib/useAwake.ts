import { useEffect, useState } from 'react'

/** Keeps the screen on. Says false when the browser can not do it. */
export function useAwake(): boolean {
  const [works, setWorks] = useState(true)
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let stopped = false
    // The phone drops the lock when the app is hidden, so it is taken again when the app is back.
    const take = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (stopped) return void next.release()
        lock = next
        setWorks(true)
      } catch {
        if (!stopped) setWorks(false)
      }
    }
    void take()
    document.addEventListener('visibilitychange', take)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', take)
      void lock?.release()
    }
  }, [])
  return works
}
