import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { t } from './i18n'
import { allowSound } from './lib/alarm'
import { exportIsDue } from './lib/backup'
import { buildContent, hide } from './lib/content'
import { saveRow } from './lib/db'
import { buildLogs } from './lib/results'
import { runExercise, runSession, toLog, type Run } from './lib/run'
import { useRun } from './lib/useRun'
import { useSync } from './lib/useSync'
import { ExercisePage } from './screens/ExercisePage'
import { FinishScreen } from './screens/FinishScreen'
import { LogList, LogPage } from './screens/History'
import { Library, startView } from './screens/Library'
import { More } from './screens/More'
import { PlanPage } from './screens/PlanPage'
import { RunScreen } from './screens/RunScreen'
import { SessionPage } from './screens/SessionPage'
import { startSuggest, Suggest } from './screens/Suggest'
import { BackButton } from './components/BackButton'

const TABS = ['today', 'library', 'progress', 'more'] as const

/** The address after #, for example library/exercise/M1. The back button of the phone then works by itself. */
function useAddress(): string {
  const read = () => location.hash.slice(1) || 'today'
  const [address, setAddress] = useState(read)
  useEffect(() => {
    const change = () => setAddress(read())
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return address
}

/** Comes back to the same place in a list, and starts at the top of a page that is opened. */
function useScrollMemory(address: string) {
  const places = useRef(new Map<string, number>())
  useEffect(() => {
    history.scrollRestoration = 'manual'
    const remember = () => places.current.set(location.hash.slice(1) || 'today', window.scrollY)
    window.addEventListener('scrollend', remember)
    return () => window.removeEventListener('scrollend', remember)
  }, [])
  useLayoutEffect(() => {
    const isList = address.split('/').length === 1 || address === 'library/suggest'
    window.scrollTo(0, isList ? (places.current.get(address) ?? 0) : 0)
  }, [address])
}

export function App() {
  const address = useAddress()
  const tab = TABS.find((name) => name === address.split('/')[0]) ?? 'today'
  const update = useUpdate()
  const sync = useSync()
  const content = useMemo(() => buildContent(sync.rows), [sync.rows])
  const [libraryView, setLibraryView] = useState(startView)
  const [suggestView, setSuggestView] = useState(startSuggest)
  const logs = useMemo(() => buildLogs(sync.rows), [sync.rows])
  const { run, start, act, clear } = useRun()
  const saved = () => void sync.syncNow()
  useScrollMemory(address)

  /** A session that is already running is never thrown away by starting another. */
  function begin(next: Run) {
    allowSound()
    if (!run) start(next)
    location.hash = 'run'
  }

  async function finish(done: Run) {
    const log = toLog(done, content.exercise, !navigator.onLine)
    await saveRow(done.id, 'session_log', log)
    if (log.sessionCode && log.verdict?.choice === 'hide') await hide('session', log.sessionCode, log.verdict.why)
    await sync.refresh()
    clear()
    // Replaced, so that the back button does not lead to a session that is over.
    location.replace(`#progress/log/${done.id}`)
    saved()
  }

  if (address === 'run' && run && content.exercise.size) {
    return run.phase === 'finish' ? (
      <main>
        <FinishScreen
          run={run}
          content={content}
          act={act}
          onSave={() => finish(run)}
          onDiscard={() => {
            clear()
            location.replace('#library')
          }}
        />
      </main>
    ) : (
      <RunScreen run={run} content={content} logs={logs} act={act} />
    )
  }

  function page() {
    if (tab === 'more') return <More sync={sync} content={content} />
    if (tab === 'progress' && logs.length) {
      const id = address.split('/')[2]
      if (!id) {
        return (
          <>
            <h1>{t.tabs.progress}</h1>
            <LogList logs={logs} content={content} />
          </>
        )
      }
      const log = logs.find((l) => l.id === id)
      if (log) {
        const waiting = sync.rows.some((r) => r.id === id && r.waiting)
        return <LogPage key={id} log={log} logs={logs} waiting={waiting} content={content} onSaved={saved} />
      }
      return (
        <>
          <BackButton />
          <p>{t.log.notFound}</p>
        </>
      )
    }
    if (tab !== 'library') return <Empty tab={tab} exportDue={exportIsDue(sync.rows)} />
    const [, kind, code] = address.split('/')
    if (!kind) return <Library content={content} view={libraryView} onView={setLibraryView} />
    if (kind === 'suggest') return <Suggest content={content} view={suggestView} onView={setSuggestView} />
    if (!content.exercise.size) return null
    const exercise = kind === 'exercise' && content.exercise.get(code)
    if (exercise) {
      const go = (surface: 'wall' | 'turf') => begin(runExercise(exercise, surface, crypto.randomUUID(), Date.now()))
      return <ExercisePage key={code} exercise={exercise} content={content} logs={logs} onStart={go} onSaved={saved} />
    }
    const session = kind === 'session' && content.session.get(code)
    if (session) {
      const go = (short: boolean) => begin(runSession(session, content.exercise, short, crypto.randomUUID(), Date.now()))
      return <SessionPage key={code} session={session} logs={logs} onStart={go} onSaved={saved} />
    }
    const plan = kind === 'plan' && content.plan.get(code)
    if (plan) return <PlanPage key={code} plan={plan} content={content} />
    return (
      <>
        <BackButton />
        <p>{t.library.notFound}</p>
      </>
    )
  }

  return (
    <>
      {update && (
        <div className="update" role="status">
          {t.update.ready}
          <button onClick={update}>{t.update.button}</button>
        </div>
      )}
      {run && (
        <div className="update" role="status">
          {t.run.running}
          <a className="button" href="#run">
            {t.run.resume}
          </a>
        </div>
      )}
      <main>{page()}</main>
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

function useUpdate() {
  const [update, setUpdate] = useState<(() => void) | null>(null)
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
  return update
}

function Empty({ tab, exportDue }: { tab: 'today' | 'progress'; exportDue: boolean }) {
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
