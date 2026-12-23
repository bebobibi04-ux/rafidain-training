import { useCallback, useEffect, useState } from 'react'
import { getMeta, setMeta } from './db'
import { step, type Action, type Run } from './run'

const KEY = 'run'

/** The session that is running. It is saved on the device after every tap, so closing the app loses nothing. */
export function useRun() {
  // Undefined until the device has answered.
  const [run, setRun] = useState<Run | null>()

  useEffect(() => {
    void getMeta<Run | null>(KEY).then((saved) => setRun((now) => (now === undefined ? (saved ?? null) : now)))
  }, [])

  useEffect(() => {
    if (run !== undefined) void setMeta(KEY, run)
  }, [run])

  const act = useCallback((action: Action) => setRun((now) => now && step(now, action)), [])
  return { run, start: setRun as (run: Run) => void, act, clear: useCallback(() => setRun(null), []) }
}
