import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import clips from '../../data/test-clips.json'
import { Account } from '../components/Account'
import { Clip, clock } from '../components/Clip'
import { t } from '../i18n'
import {
  addLog,
  finishSession,
  getActiveSession,
  getMeta,
  saveSet,
  setMeta,
  startSession,
  type ActiveSession,
  type LogRow
} from '../lib/db'
import { deviceName, isInstalled } from '../lib/device'
import { install, useInstallOffer } from '../lib/install'
import { createNotificationKeys, enableNotifications, pushConfigured, pushSupported } from '../lib/push'
import { sendEverythingAgain } from '../lib/sync'
import { messageOf, type SyncState } from '../lib/useSync'

type TestId = 'sync' | 'offline' | 'install' | 'push' | 'video' | 'screen'
type Verdict = 'worked' | 'failed'
type Verdicts = Partial<Record<TestId, Verdict>>

const VERDICTS = 'testVerdicts'
const SETS = 5

export function Tests({ sync }: { sync: SyncState }) {
  const [verdicts, setVerdicts] = useState<Verdicts>({})
  // Facts that each test adds to the report. They never include the email or any address.
  const facts = useRef<Record<string, string>>({})
  const note = useCallback((name: string, value: string) => void (facts.current[name] = value), [])

  useEffect(() => void getMeta<Verdicts>(VERDICTS).then((v) => v && setVerdicts(v)), [])

  const judge = (id: TestId, verdict: Verdict) => {
    const next = { ...verdicts, [id]: verdict }
    setVerdicts(next)
    void setMeta(VERDICTS, next)
  }
  const card = (number: number, id: TestId) => ({ number, title: t.tests[id].title, verdict: verdicts[id], onJudge: (v: Verdict) => judge(id, v) })

  return (
    <div className="tests">
      <h1>{t.tests.title}</h1>
      <p>{t.tests.intro}</p>
      <Account sync={sync} />
      <TestCard {...card(1, 'sync')}>
        <SyncTest sync={sync} />
      </TestCard>
      <TestCard {...card(2, 'offline')}>
        <OfflineTest sync={sync} />
      </TestCard>
      <TestCard {...card(3, 'install')}>
        <InstallTest />
      </TestCard>
      <TestCard {...card(4, 'push')}>
        <PushTest sync={sync} />
      </TestCard>
      <TestCard {...card(5, 'video')}>
        <VideoTest note={note} />
      </TestCard>
      <TestCard {...card(6, 'screen')}>
        <ScreenTest note={note} />
      </TestCard>
      <Report verdicts={verdicts} sync={sync} facts={facts.current} />
    </div>
  )
}

interface CardProps {
  number: number
  title: string
  verdict?: Verdict
  onJudge(verdict: Verdict): void
  children: ReactNode
}

function TestCard({ number, title, verdict, onJudge, children }: CardProps) {
  return (
    <section className="panel test" data-verdict={verdict}>
      <h2>
        <span className="number">{number}</span>
        {title}
      </h2>
      {children}
      <div className="verdict">
        <button aria-pressed={verdict === 'worked'} onClick={() => onJudge('worked')}>
          {t.tests.worked}
        </button>
        <button aria-pressed={verdict === 'failed'} onClick={() => onJudge('failed')}>
          {t.tests.failed}
        </button>
      </div>
    </section>
  )
}

function SyncTest({ sync }: { sync: SyncState }) {
  const text = t.tests.sync
  if (sync.account !== 'signedIn') return <p className="muted">{t.tests.needsSignIn}</p>
  return (
    <>
      <p>{text.how}</p>
      <button className="primary" onClick={() => void addLog({ kind: 'message', device: deviceName() }).then(sync.syncNow)}>
        {text.send}
      </button>
      {sync.logs.length ? (
        <ul className="logs">
          {sync.logs.slice(0, 6).map((log) => (
            <LogLine key={log.id} log={log} />
          ))}
        </ul>
      ) : (
        <p className="muted">{text.none}</p>
      )}
    </>
  )
}

function LogLine({ log }: { log: LogRow }) {
  const text = t.tests.sync
  return (
    <li>
      <strong>{new Date(log.changedAt).toLocaleTimeString('sv-SE')}</strong>
      <span>
        {log.data.kind === 'session' ? text.session(log.data.sets?.length ?? 0) : text.message}, {log.data.device}
      </span>
      <span className={log.waiting ? 'waiting' : 'muted'}>{log.waiting ? text.waiting : text.sent}</span>
    </li>
  )
}

function OfflineTest({ sync }: { sync: SyncState }) {
  const text = t.tests.offline
  const [session, setSession] = useState<ActiveSession | null>(null)
  const busy = useRef(false)

  useEffect(() => void getActiveSession().then((s) => s && setSession(s)), [])

  // Two quick taps must not save the same set twice.
  const once = (work: () => Promise<void>) => async () => {
    if (busy.current) return
    busy.current = true
    try {
      await work()
    } finally {
      busy.current = false
    }
  }

  const done = session?.sets.length ?? 0
  return (
    <>
      <ol>
        {text.how.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {!session && (
        <button className="primary" onClick={once(async () => setSession(await startSession()))}>
          {text.start}
        </button>
      )}
      {session && <p className="big">{text.progress(done)}</p>}
      {session && done < SETS && (
        <button className="primary" onClick={once(async () => setSession(await saveSet(session, navigator.onLine)))}>
          {text.set(done + 1)}
        </button>
      )}
      {session && done >= SETS && (
        <button
          className="primary"
          onClick={once(async () => {
            await finishSession(session, deviceName())
            setSession(null)
            void sync.syncNow()
          })}
        >
          {text.finish}
        </button>
      )}
      {sync.account === 'signedIn' && (
        <>
          <p>
            {text.counts}: <strong>{sync.logs.length}</strong> / <strong>{sync.inDatabase ?? '?'}</strong>
          </p>
          <button onClick={once(async () => sendEverythingAgain().then(sync.syncNow))}>{text.again}</button>
          <p className="muted">{text.againHint}</p>
        </>
      )}
    </>
  )
}

function InstallTest() {
  const text = t.tests.install
  const offer = useInstallOffer()
  if (isInstalled()) return <p className="good">{text.done}</p>
  return (
    <>
      <p>{text.how}</p>
      <p className="muted">{text.notYet}</p>
      {offer && (
        <button className="primary" onClick={() => void install()}>
          {text.button}
        </button>
      )}
    </>
  )
}

function PushTest({ sync }: { sync: SyncState }) {
  const text = t.tests.push
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  const enable = async () => {
    try {
      const ok = (await enableNotifications()) === 'ok'
      setResult({ ok, text: ok ? text.ok : text.denied })
    } catch (e) {
      setResult({ ok: false, text: messageOf(e) })
    }
  }

  return (
    <>
      <p>{text.how}</p>
      {!pushSupported ? (
        <p className="bad">{text.unsupported}</p>
      ) : !pushConfigured ? (
        <>
          <p className="muted">{text.noKey}</p>
          <KeyMaker />
        </>
      ) : sync.account !== 'signedIn' ? (
        <p className="muted">{t.tests.needsSignIn}</p>
      ) : (
        <button className="primary" onClick={() => void enable()}>
          {text.enable}
        </button>
      )}
      {result && <p className={result.ok ? 'good' : 'bad'}>{result.text}</p>}
    </>
  )
}

function KeyMaker() {
  const text = t.tests.push
  const [keys, setKeys] = useState<{ publicKey: string; privateKey: string } | null>(null)
  return (
    <details>
      <summary>{text.keysTitle}</summary>
      <p>{text.keysHow}</p>
      {keys ? (
        <>
          <CopyButton label={text.copyPrivate} text={() => keys.privateKey} />
          <CopyButton label={text.copyPublic} text={() => keys.publicKey} />
        </>
      ) : (
        <button onClick={() => void createNotificationKeys().then(setKeys)}>{text.keysCreate}</button>
      )}
    </details>
  )
}

type Note = (name: string, value: string) => void

function VideoTest({ note }: { note: Note }) {
  const youtube = useCallback((state: string, loops: number) => note('YouTube', `${state}, ${loops} loops`), [note])
  const tiktok = useCallback((state: string, loops: number) => note('TikTok', `${state}, ${loops} loops`), [note])
  return (
    <>
      <p>{t.tests.video.how}</p>
      <Clip platform="youtube" clip={clips.youtube} onChange={youtube} />
      <Clip platform="tiktok" clip={clips.tiktok} onChange={tiktok} />
    </>
  )
}

const REST_SEC = 20

function ScreenTest({ note }: { note: Note }) {
  const text = t.tests.screen
  const [running, setRunning] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [vibrations, setVibrations] = useState(0)
  const [lock, setLock] = useState<'on' | 'lost' | 'none'>('none')

  useEffect(() => {
    if (!running) return
    let sentinel: WakeLockSentinel | null = null
    let stopped = false
    setSeconds(0)
    setVibrations(0)

    const acquire = async () => {
      try {
        const next = await navigator.wakeLock.request('screen')
        if (stopped) return void next.release()
        sentinel = next
        setLock('on')
        next.addEventListener('release', () => !stopped && setLock('lost'))
      } catch {
        if (!stopped) setLock('none')
      }
    }
    // The phone drops the lock when the app is hidden, so it is taken again when the app is back.
    const back = () => document.visibilityState === 'visible' && void acquire()
    void acquire()
    document.addEventListener('visibilitychange', back)

    const started = Date.now()
    let buzzes = 0
    const timer = setInterval(() => {
      const passed = Math.floor((Date.now() - started) / 1000)
      setSeconds(passed)
      if (passed >= (buzzes + 1) * REST_SEC) {
        buzzes = Math.floor(passed / REST_SEC)
        if (navigator.vibrate?.([400, 150, 400])) setVibrations((n) => n + 1)
      }
    }, 250)

    return () => {
      stopped = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', back)
      void sentinel?.release()
    }
  }, [running])

  useEffect(() => {
    if (seconds) note('Screen', `lock ${lock}, ${seconds} s, vibrated ${vibrations} times`)
  }, [lock, seconds, vibrations, note])

  return (
    <>
      <p>{text.how}</p>
      <button className={running ? '' : 'primary'} onClick={() => setRunning(!running)}>
        {running ? text.stop : text.start}
      </button>
      {seconds > 0 && (
        <p>
          <span className={lock === 'on' ? 'good' : 'bad'}>
            {lock === 'on' ? text.on(clock(seconds)) : lock === 'lost' ? text.lost : text.noLock}
          </span>{' '}
          {'vibrate' in navigator ? text.vibrated(vibrations) : text.noVibration}.
        </p>
      )}
    </>
  )
}

function Report({ verdicts, sync, facts }: { verdicts: Verdicts; sync: SyncState; facts: Record<string, string> }) {
  const build = () =>
    [
      `Rafidain Training, step 1, ${deviceName()}`,
      ...(['sync', 'offline', 'install', 'push', 'video', 'screen'] as const).map(
        (id, i) => `${i + 1}. ${t.tests[id].title}: ${verdicts[id] ?? 'not tested'}`
      ),
      `Installed: ${isInstalled()}. Offline ready: ${Boolean(navigator.serviceWorker?.controller)}. Online: ${navigator.onLine}`,
      `Account: ${sync.account}. Logs here ${sync.logs.length}, waiting ${sync.logs.filter((l) => l.waiting).length}, in database ${sync.inDatabase ?? '?'}`,
      `Sync error: ${sync.error ?? 'none'}`,
      `Notifications: ${pushSupported ? Notification.permission : 'not supported'}`,
      ...Object.entries(facts).map(([name, value]) => `${name}: ${value}`),
      navigator.userAgent
    ].join('\n')
  return (
    <section className="panel">
      <h2>{t.report.title}</h2>
      <CopyButton label={t.report.button} text={build} />
    </section>
  )
}

function CopyButton({ label, text }: { label: string; text: () => string }) {
  const [result, setResult] = useState<'copied' | 'failed' | null>(null)
  const copy = () =>
    navigator.clipboard.writeText(text()).then(
      () => setResult('copied'),
      () => setResult('failed')
    )
  return (
    <button className="copy" onClick={() => void copy()}>
      {result ? `${label}: ${t.report[result].toLowerCase()}` : label}
    </button>
  )
}
