import { useState, type FormEvent } from 'react'
import { t } from '../i18n'
import { supabase } from '../lib/supabase'
import type { SyncState } from '../lib/useSync'

export function Account({ sync }: { sync: SyncState }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function signIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    const { error } = await supabase!.auth.signInWithPassword({
      email: String(form.get('email')).trim(),
      password: String(form.get('password'))
    })
    setBusy(false)
    setError(error?.message ?? null)
  }

  return (
    <section className="panel">
      <h2>{t.account.title}</h2>
      {sync.account === 'notConnected' && <p>{t.account.notConnected}</p>}
      {sync.account === 'signedOut' && (
        <form onSubmit={signIn}>
          <label>
            {t.account.email}
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>
            {t.account.password}
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <button className="primary" disabled={busy}>
            {busy ? t.account.signingIn : t.account.signIn}
          </button>
          {error && <p className="bad">{t.account.failed(error)}</p>}
        </form>
      )}
      {sync.account === 'signedIn' && (
        <>
          <p>{t.account.signedIn}</p>
          <SyncStatus sync={sync} />
          <button className="quiet" onClick={() => void supabase!.auth.signOut({ scope: 'local' })}>
            {t.account.signOut}
          </button>
        </>
      )}
    </section>
  )
}

function SyncStatus({ sync }: { sync: SyncState }) {
  const waiting = sync.rows.filter((r) => r.waiting).length
  return (
    <p className="muted">
      {waiting ? t.sync.waiting(waiting) : t.sync.allSent}.{' '}
      {!navigator.onLine
        ? t.sync.offline
        : sync.lastSynced
          ? t.sync.lastSynced(sync.lastSynced.toLocaleTimeString('sv-SE'))
          : t.sync.never}
      .{sync.error && <span className="bad"> {t.sync.failed(sync.error)}</span>}
    </p>
  )
}
