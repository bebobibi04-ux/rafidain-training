import { useState } from 'react'
import { Account } from '../components/Account'
import { Backup } from '../components/Backup'
import { WeekSettings } from '../components/WeekSettings'
import { t } from '../i18n'
import { visible, type Content } from '../lib/content'
import { install, useInstallOffer } from '../lib/install'
import { enableNotifications, pushSupported } from '../lib/push'
import { messageOf, type SyncState } from '../lib/useSync'

export function More({ sync, content }: { sync: SyncState; content: Content }) {
  const offer = useInstallOffer()
  return (
    <>
      <h1>{t.tabs.more}</h1>
      {offer && (
        <button className="primary" onClick={() => void install()}>
          {t.install.button}
        </button>
      )}
      <Account sync={sync} />
      <WeekSettings sync={sync} />
      <Contents sync={sync} content={content} />
      <Backup sync={sync} />
      <Notifications sync={sync} />
    </>
  )
}

function Contents({ sync, content }: { sync: SyncState; content: Content }) {
  const counts = {
    exercise: visible(content.exercise).length,
    session: visible(content.session).length,
    plan: visible(content.plan).length,
    skill: visible(content.skill).length
  }
  const newest = sync.rows.reduce((d, r) => (r.id.startsWith('library/') && r.changedAt > d ? r.changedAt : d), '')
  return (
    <section className="panel">
      <h2>{t.content.title}</h2>
      {newest ? (
        <>
          <dl className="counts">
            {(Object.keys(counts) as (keyof typeof counts)[]).map((kind) => (
              <div key={kind}>
                <dt>{t.content.counts[kind]}</dt>
                <dd>{counts[kind]}</dd>
              </div>
            ))}
          </dl>
          <p className="muted">{t.content.published(new Date(newest).toLocaleDateString('sv-SE'))}</p>
        </>
      ) : (
        <p className="muted">{t.content.loading}</p>
      )}
    </section>
  )
}

function Notifications({ sync }: { sync: SyncState }) {
  const text = t.notifications
  const [on, setOn] = useState(() => pushSupported && Notification.permission === 'granted')
  const [problem, setProblem] = useState<string | null>(null)

  const enable = async () => {
    try {
      const ok = (await enableNotifications()) === 'ok'
      setOn(ok)
      setProblem(ok ? null : text.denied)
    } catch (e) {
      setProblem(messageOf(e))
    }
  }

  return (
    <section className="panel">
      <h2>{text.title}</h2>
      {!pushSupported ? (
        <p className="muted">{text.unsupported}</p>
      ) : on ? (
        <p>{text.on}</p>
      ) : sync.account !== 'signedIn' ? (
        <p className="muted">{text.needsSignIn}</p>
      ) : (
        <button onClick={() => void enable()}>{text.enable}</button>
      )}
      {problem && <p className="bad">{problem}</p>}
    </section>
  )
}
