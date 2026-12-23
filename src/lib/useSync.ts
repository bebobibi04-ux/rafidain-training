import { useCallback, useEffect, useRef, useState } from 'react'
import { allLogs, type LogRow } from './db'
import { countInDatabase, remote, supabase } from './supabase'
import { sync } from './sync'

export type Account = 'notConnected' | 'signedOut' | 'signedIn'

const ACCOUNT_KEY = 'rafidain.signedIn'
const POLL_MS = 15_000

/** Signing in, sending what waits, and reading what other devices saved. */
export function useSync() {
  // Without a network the login can not be refreshed, so the app remembers that this device is signed in.
  const [account, setAccount] = useState<Account>(() =>
    !supabase ? 'notConnected' : localStorage.getItem(ACCOUNT_KEY) ? 'signedIn' : 'signedOut'
  )
  const [logs, setLogs] = useState<LogRow[]>([])
  const [inDatabase, setInDatabase] = useState<number | null>(null)
  const [lastSynced, setLastSynced] = useState<Date | null>(null)
  const [error, setError] = useState<string | null>(null)
  const running = useRef(false)
  const again = useRef(false)

  const refresh = useCallback(async () => setLogs(await allLogs()), [])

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
      setInDatabase(await countInDatabase())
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
    void syncNow()
    if (!supabase || account !== 'signedIn') return
    const wake = () => {
      if (document.visibilityState === 'visible') void syncNow()
    }
    // Live messages bring changes at once. The timer is the safety net if they do not arrive.
    const client = supabase
    const channel = client
      .channel('test_logs')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'test_logs' }, () => void syncNow())
      .subscribe()
    const timer = setInterval(wake, POLL_MS)
    window.addEventListener('online', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      void client.removeChannel(channel)
      clearInterval(timer)
      window.removeEventListener('online', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [account, syncNow])

  return { account, logs, inDatabase, lastSynced, error, syncNow }
}

export type SyncState = ReturnType<typeof useSync>

export function messageOf(e: unknown): string {
  return e && typeof e === 'object' && 'message' in e ? String(e.message) : String(e)
}
