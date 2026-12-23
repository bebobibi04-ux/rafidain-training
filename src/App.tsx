import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { t } from './i18n'
import { BackButton } from './components/BackButton'
import { Rivers } from './components/Rivers'
import { progressOf } from './lib/activePlan'
import { allowSound } from './lib/alarm'
import { exportIsDue } from './lib/backup'
import { compose, draftFrom, emptyDraft, nextCode, toSession, type Draft, type LENGTHS, type Place } from './lib/builder'
import { buildContent, hide, saveOwnSession } from './lib/content'
import { saveRow } from './lib/db'
import type { Plan, Session, TodayAnswers } from './lib/model'
import { buildActivities, buildLogs } from './lib/results'
import { testOf, testSession, type When } from './lib/planTest'
import { runExercise, runPlanTest, runSession, toLog, type Run, type Version } from './lib/run'
import { changeSettings, settingsOf } from './lib/settings'
import { answersFromLogs, isComplete } from './lib/today'
import { useDrafts } from './lib/useDrafts'
import { useRun } from './lib/useRun'
import { useSync } from './lib/useSync'
import { useToday } from './lib/useToday'
import { countXp } from './lib/xp'
import { ActivityPage } from './screens/ActivityPage'
import { Builder } from './screens/Builder'
import { ExercisePage } from './screens/ExercisePage'
import { FinishScreen } from './screens/FinishScreen'
import { LogPage } from './screens/History'
import { Library, startView } from './screens/Library'
import { LogEdit } from './screens/LogEdit'
import { More } from './screens/More'
import { PlanPage } from './screens/PlanPage'
import { Progress, ResultsPage, SkillPage, type ProgressView } from './screens/Progress'
import { RunScreen } from './screens/RunScreen'
import { SessionPage } from './screens/SessionPage'
import { startSuggest, Suggest } from './screens/Suggest'
import { Today } from './screens/Today'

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
  const [progressView, setProgressView] = useState<ProgressView>('levels')
  const logs = useMemo(() => buildLogs(sync.rows), [sync.rows])
  const activities = useMemo(() => buildActivities(sync.rows), [sync.rows])
  const settings = useMemo(() => settingsOf(sync.rows), [sync.rows])
  const today = useToday()
  const activePlan = settings.activePlan ? content.plan.get(settings.activePlan.code) : undefined
  const progress = useMemo(
    () => (activePlan ? progressOf(activePlan, settings.activePlan!.startedAt, logs, content) : null),
    // The day decides when a new week in the plan begins.
    [activePlan, settings, logs, content, today.day]
  )
  const test = useMemo(
    () => (progress ? testOf(progress, settings.activePlan!.startedAt, logs, content) : null),
    [progress, settings, logs, content]
  )
  const drafts = useDrafts()
  const xp = useMemo(() => countXp(logs, content, settings, today.day), [logs, content, settings, today.day])
  const { run, start, act, clear } = useRun()
  const saved = () => void sync.syncNow()
  useScrollMemory(address)

  /** A session that is already running is never thrown away by starting another. */
  function begin(next: Run) {
    allowSound()
    if (!run) start(next)
    location.hash = 'run'
  }

  const answersToday = { ...answersFromLogs(today.day, logs, activities), ...today.own }

  function startSession(session: Session, version: Version, more: Partial<Run> = {}, answers: Partial<TodayAnswers> = answersToday) {
    begin({
      ...runSession(session, content.exercise, version, crypto.randomUUID(), Date.now()),
      today: isComplete(answers) ? answers : null,
      ...more
    })
  }

  function startTest(plan: Plan, when: When, place: Place) {
    const session = testSession(plan, content)
    if (session) startSession(session, 'whole', { planTest: { plan: plan.code, when } })
    else begin(runPlanTest(plan, when, place, content.exercise, crypto.randomUUID(), Date.now()))
  }

  async function saveBuilt(key: string, draft: Draft) {
    const code = draft.code ?? nextCode(content)
    await saveOwnSession(toSession(draft, code, content))
    await sync.refresh()
    drafts.set(key, null)
    // Replaced, so that the back button does not lead to a draft that is saved.
    location.replace(`#library/session/${code}`)
    saved()
  }

  async function goBackSaved() {
    await sync.refresh()
    history.back()
    saved()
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
    if (tab === 'today') {
      if (address === 'today/activity') return <ActivityPage today={today.day} onSaved={goBackSaved} />
      if (!content.exercise.size || !today.ready) return null
      return (
        <Today
          today={today}
          content={content}
          logs={logs}
          activities={activities}
          settings={settings}
          progress={progress}
          exportDue={exportIsDue(sync.rows)}
          test={test}
          onStart={({ session, short }, answers) => startSession(session, short ? 'short' : 'whole', {}, answers)}
        />
      )
    }
    if (tab === 'progress') {
      const [, kind, id] = address.split('/')
      if (!logs.length && !activities.length) return <Empty />
      const skill = kind === 'skill' && content.skill.get(id)
      if (skill) return <SkillPage skill={skill} today={today.day} logs={logs} content={content} xp={xp} />
      const exercise = kind === 'exercise' && content.exercise.get(id)
      if (exercise) return <ResultsPage exercise={exercise} logs={logs} />
      if (!id) {
        return (
          <Progress
            view={progressView}
            onView={setProgressView}
            today={today.day}
            logs={logs}
            activities={activities}
            content={content}
            settings={settings}
            xp={xp}
          />
        )
      }
      const activity = kind === 'activity' && activities.find((a) => a.id === id)
      if (activity) return <ActivityPage key={id} activity={activity} today={today.day} onSaved={goBackSaved} />
      const log = logs.find((l) => l.id === id)
      if (log && kind === 'edit') return <LogEdit key={id} log={log} content={content} onSaved={goBackSaved} />
      if (log) {
        const waiting = sync.rows.some((r) => r.id === id && r.waiting)
        return <LogPage key={id} log={log} logs={logs} xp={xp.byLog.get(id) ?? null} waiting={waiting} content={content} onSaved={saved} />
      }
      return (
        <>
          <BackButton />
          <p>{t.log.notFound}</p>
        </>
      )
    }
    const [, kind, code] = address.split('/')
    if (!kind) return <Library content={content} view={libraryView} onView={setLibraryView} />
    if (kind === 'suggest') {
      const build = (length: (typeof LENGTHS)[number]) => {
        drafts.set('suggest', compose(content, suggestView.skills, suggestView.place, length, logs))
        location.hash = 'library/build/suggest'
      }
      return <Suggest content={content} view={suggestView} onView={setSuggestView} onBuild={build} />
    }
    if (!content.exercise.size) return null
    if (kind === 'build') {
      if (!drafts.drafts) return null
      const key = address.split('/').slice(2).join('/')
      const from = content.session.get(address.split('/')[3])
      const fresh = () => (from ? draftFrom(from, code === 'copy') : emptyDraft())
      return (
        <Builder
          key={key}
          draft={drafts.drafts[key] ?? fresh()}
          content={content}
          onChange={(draft) => drafts.set(key, draft)}
          onSave={(draft) => saveBuilt(key, draft)}
          onStartOver={() => drafts.set(key, null)}
        />
      )
    }
    const exercise = kind === 'exercise' && content.exercise.get(code)
    if (exercise) {
      const go = (surface: 'wall' | 'turf') => begin(runExercise(exercise, surface, crypto.randomUUID(), Date.now()))
      return <ExercisePage key={code} exercise={exercise} content={content} logs={logs} onStart={go} onSaved={saved} />
    }
    const session = kind === 'session' && content.session.get(code)
    if (session) {
      return (
        <SessionPage
          key={code}
          session={session}
          logs={logs}
          tired={answersToday.heavyYesterday === true || answersToday.body === 'tired'}
          onStart={(version) => startSession(session, version)}
          onSaved={saved}
        />
      )
    }
    const plan = kind === 'plan' && content.plan.get(code)
    if (plan) {
      const setActive = (active: boolean) =>
        void changeSettings((old) => ({ ...old, activePlan: active ? { code, startedAt: new Date().toISOString() } : null })).then(saved)
      return <PlanPage key={code} plan={plan} content={content} progress={progress} test={test} onTest={(when, place) => startTest(plan, when, place)} onActive={setActive} />
    }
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

function Empty() {
  return (
    <div className="empty">
      <Rivers />
      <h1>{t.tabs.progress}</h1>
      <p>{t.empty.progress}</p>
    </div>
  )
}
