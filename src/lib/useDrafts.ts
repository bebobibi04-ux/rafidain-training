import { useCallback, useEffect, useState } from 'react'
import type { Draft } from './builder'
import { getMeta, setMeta } from './db'

const KEY = 'drafts'
type Drafts = Record<string, Draft>

/** Sessions that are being built, kept on this device until they are saved, so that nothing is lost when the app closes. */
export function useDrafts() {
  const [drafts, setDrafts] = useState<Drafts>()

  useEffect(() => {
    void getMeta<Drafts>(KEY).then((saved) => setDrafts((now) => now ?? saved ?? {}))
  }, [])

  useEffect(() => {
    if (drafts) void setMeta(KEY, drafts)
  }, [drafts])

  /** Null throws the draft away. */
  const set = useCallback((key: string, draft: Draft | null) => {
    setDrafts((old) => {
      const { [key]: _, ...others } = old ?? {}
      return draft ? { ...others, [key]: draft } : others
    })
  }, [])

  return { drafts, set }
}
