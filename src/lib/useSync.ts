import { useCallback, useEffect, useRef, useState } from 'react'
import { allRows, type Row } from './db'
import { importShippedLibrary } from './library'
import { remote, supabase } from './supabase'
import { sync } from './sync'

export type Account = 'notConnected' | 'signedOut' | 'signedIn'

const ACCOUNT_KEY = 'rafidain.signedIn'
const POLL_MS = 15_000
// Saving many rows sends many live messages. They are answered with one sync.
const LIVE_WAIT_MS = 300
const FIRST_SYNC_MS = 8_000

/** Signing in, sending what waits, and reading what other devices saved. */
export function useSync() {
  // Without a network the login can not be refreshed, so the app remembers that this device is signed in.
  const [account, setAccount] = useState<Account>(() =>
    !supabase ? 'notConnected' : localStorage.getItem(ACCOUNT_KEY) ? 'signedIn' : 'signedOut'
  )
  const [rows, setRows] = useState<Row[]>([])
  const [lastSynced, setLastSynced] = useState<Date | null>(null)
  const [error, setError] = useState<string | null>(null)
  const running = useRef(false)
  const again = useRef(false)

  const refresh = useCallback(async () => {
    const next = await allRows()
    // The same list is kept when nothing has changed, so that the screen is not drawn again for nothing.
    setRows((old) => (sameRows(old, next) ? old : next))
  }, [])

  const syncNow = useCallback(async () => {
    await refresh()
    if (!supabase || !navigator.onLine || !localStorage.getItem(ACCOUNT_KEY)) return
    if (running.current) {
      again.current = true
      return
    }
    running.current = true
    try {
      do {
        again.current = false
        await sync(remote)
      } while (again.current)
      setLastSynced(new Date())
      setError(null)
    } catch (e) {
      setError(messageOf(e))
    } finally {
      running.current = false
      await refresh()
    }
  }, [refresh])

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        localStorage.setItem(ACCOUNT_KEY, '1')
        setAccount('signedIn')
      } else if (event === 'SIGNED_OUT') {
        localStorage.removeItem(ACCOUNT_KEY)
        setAccount('signedOut')
      }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const start = async () => {
      // What other devices have saved comes first, so that a new device does not send the library again.
      // A slow network must not keep the library away.
      await Promise.race([syncNow(), new Promise((done) => setTimeout(done, FIRST_SYNC_MS))])
      await importShippedLibrary()
      await syncNow()
    }
    start().catch((e) => setError(messageOf(e)))
    if (!supabase || account !== 'signedIn') return
    const wake = () => {
      if (document.visibilityState === 'visible') void syncNow()
    }
    // Live messages bring changes at once. The timer is the safety net if they do not arrive.
    const client = supabase
    let live: ReturnType<typeof setTimeout> | undefined
    const channel = client
      .channel('items')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, () => {
        clearTimeout(live)
        live = setTimeout(wake, LIVE_WAIT_MS)
      })
      .subscribe()
    const timer = setInterval(wake, POLL_MS)
    window.addEventListener('online', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      void client.removeChannel(channel)
      clearTimeout(live)
      clearInterval(timer)
      window.removeEventListener('online', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [account, syncNow])

  return { account, rows, lastSynced, error, refresh, syncNow }
}

export type SyncState = ReturnType<typeof useSync>

function sameRows(a: Row[], b: Row[]): boolean {
  return a.length === b.length && a.every((row, i) => row.id === b[i].id && row.changedAt === b[i].changedAt && row.waiting === b[i].waiting)
}

export function messageOf(e: unknown): string {
  return e && typeof e === 'object' && 'message' in e ? String(e.message) : String(e)
}
