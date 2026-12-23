import { useEffect, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { t } from './i18n'
import { exportIsDue } from './lib/backup'
import { useSync } from './lib/useSync'
import { More } from './screens/More'

const TABS = ['today', 'library', 'progress', 'more'] as const
type Tab = (typeof TABS)[number]

const tabFromAddress = (): Tab => TABS.find((tab) => location.hash === `#${tab}`) ?? 'today'

export function App() {
  const [tab, setTab] = useState(tabFromAddress)
  const [update, setUpdate] = useState<(() => void) | null>(null)
  const sync = useSync()

  useEffect(() => {
    const change = () => setTab(tabFromAddress())
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])

  useEffect(() => {
    let registration: ServiceWorkerRegistration | undefined
    const apply = registerSW({
      onNeedRefresh: () => setUpdate(() => () => void apply(true)),
      onRegisteredSW: (_url, r) => (registration = r)
    })
    const check = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) registration?.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', check)
    // Asks the phone not to clear the saved logs when it runs low on space.
    void navigator.storage?.persist?.()
    return () => document.removeEventListener('visibilitychange', check)
  }, [])

  return (
    <>
      {update && (
        <div className="update" role="status">
          {t.update.ready}
          <button onClick={update}>{t.update.button}</button>
        </div>
      )}
      <main>{tab === 'more' ? <More sync={sync} /> : <Empty tab={tab} exportDue={exportIsDue(sync.rows)} />}</main>
      <nav>
        {TABS.map((name) => (
          <a key={name} href={`#${name}`} aria-current={name === tab ? 'page' : undefined}>
            {t.tabs[name]}
          </a>
        ))}
      </nav>
    </>
  )
}

function Empty({ tab, exportDue }: { tab: Exclude<Tab, 'more'>; exportDue: boolean }) {
  return (
    <div className="empty">
      <Rivers />
      <h1>{tab === 'today' ? t.appName : t.tabs[tab]}</h1>
      <p>{t.empty[tab]}</p>
      {tab === 'today' && exportDue && (
        <>
          <p>{t.backup.due}</p>
          <a className="button" href="#more">
            {t.backup.open}
          </a>
        </>
      )}
    </div>
  )
}

/** The two rivers that the name comes from, drawn like chalk lines on a pitch. */
function Rivers() {
  return (
    <svg className="rivers" viewBox="0 0 400 160" aria-hidden="true">
      <path d="M-10 30 C70 0 110 70 190 58 S320 40 410 104" />
      <path d="M-10 118 C60 150 120 84 196 96 S330 142 410 126" />
    </svg>
  )
}
