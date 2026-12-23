import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Clip, clock } from '../components/Clip'
import { Stepper } from '../components/Stepper'
import { t } from '../i18n'
import { allowSound, start, tick, timeIsUp } from '../lib/alarm'
import type { Content } from '../lib/content'
import type { MeasureKind, SetResult } from '../lib/model'
import { lastResult, type Log } from '../lib/results'
import { COUNTDOWN_SECONDS, currentSet, isOutOf, type Action, type Run, type RunSet } from '../lib/run'
import { useAwake } from '../lib/useAwake'

/** Later than this the sound would come as a surprise, for example when the app is opened again. */
const LATE_MS = 5_000
/** Cold hands tap twice. The button that takes the place of another one waits this long before it listens. */
const DOUBLE_TAP_MS = 500

interface Props {
  run: Run
  content: Content
  logs: Log[]
  act(action: Action): void
}

export function RunScreen({ run, content, logs, act }: Props) {
  const awake = useAwake()
  const set = currentSet(run)!
  const exercise = set.exerciseCode ? content.exercise.get(set.exerciseCode) : undefined
  const test = run.planTest ? content.plan.get(run.planTest.plan)?.test : undefined
  const block = run.sessionCode ? content.session.get(run.sessionCode)?.blocks[set.blockIndex] : test?.blocks?.[set.blockIndex]
  const leaveTo = run.planTest ? `plan/${run.planTest.plan}` : run.sessionCode ? `session/${run.sessionCode}` : `exercise/${set.exerciseCode}`
  const top = useRef<HTMLDivElement>(null)
  // In braces, because scrollTo gives back a promise in new browsers and React would call it as a clean-up.
  useEffect(() => {
    top.current?.scrollTo(0, 0)
  }, [set.blockIndex])

  const parts = [...new Set(run.sets.filter((s) => s.exerciseCode).map((s) => s.blockIndex))]
  const position = parts.indexOf(set.blockIndex)

  return (
    <div className="run">
      <header>
        <a className="button quiet" href={`#library/${leaveTo}`}>
          {t.run.leave}
        </a>
        <span>{position < 0 ? set.label : t.run.position(position + 1, parts.length)}</span>
        <button className="quiet" onClick={() => act({ do: 'undo', now: Date.now() })}>
          {t.run.undo}
        </button>
        <button className="quiet" onClick={() => act({ do: 'end', now: Date.now() })}>
          {t.run.end}
        </button>
      </header>

      <div className="run-text" ref={top}>
        <h1>
          {set.label} {set.exerciseCode && <span className="code">{set.exerciseCode}</span>}
        </h1>
        {!awake && <p className="bad">{t.run.dark}</p>}
        {exercise?.videos[0] && <Clip video={exercise.videos[0]} />}
        {exercise && exercise.coachingPoints.length > 0 && (
          <details className="cues">
            <summary>{t.exercise.coaching}</summary>
            <ul>
              {exercise.coachingPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </details>
        )}
        {block?.why && <p>{block.why}</p>}
        {block?.distance && <p>{block.distance}</p>}
        {block?.score && (
          <p>
            <strong>{t.session.score}:</strong> {block.score}
          </p>
        )}
        {block?.note && <p>{block.note}</p>}
        {test && !run.sessionCode && <p>{test.protocol}</p>}
        {exercise && (
          <ol>
            {exercise.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        )}
      </div>

      <Deck key={run.results.length} run={run} set={set} score={block?.score} logs={logs} act={act} />
    </div>
  )
}

/** Everything that is tapped during a set, in the lower half where the thumb is. */
function Deck({ run, set, score, logs, act }: { run: Run; set: RunSet; score?: string | null; logs: Log[]; act(action: Action): void }) {
  const { phase, since } = run
  const [late, setLate] = useState(false)
  const last = run.results.at(-1)
  const shownAt = useRef(0)
  useEffect(() => {
    shownAt.current = Date.now()
  }, [phase, late])
  const notTwice = (e: MouseEvent) => {
    if (Date.now() - shownAt.current < DOUBLE_TAP_MS) e.stopPropagation()
  }
  const send = (what: 'play' | 'done' | 'skipRest' | 'skipSet' | 'skipExercise') => () => {
    allowSound()
    act({ do: what, now: Date.now() })
  }

  const lasts = phase === 'countdown' ? COUNTDOWN_SECONDS : phase === 'work' ? set.seconds : phase === 'rest' ? run.sets[run.results.length - 1].restSeconds : null
  const passed = usePassed(since, phase === 'countdown' || phase === 'work' || phase === 'rest')
  const left = lasts === null ? null : Math.max(0, Math.ceil(lasts - passed))
  const over = lasts !== null && passed >= lasts

  useEffect(() => {
    if (!over || lasts === null) return
    const endedAt = since + lasts * 1000
    const inTime = Date.now() - endedAt < LATE_MS
    if (phase === 'countdown') {
      if (inTime) start()
      act({ do: 'go', now: endedAt })
    } else {
      if (inTime) timeIsUp()
      act({ do: phase === 'work' ? 'done' : 'skipRest', now: phase === 'work' ? endedAt : Date.now() })
    }
  }, [over, lasts, phase, since, act])

  useEffect(() => {
    if (phase === 'countdown' && left) tick()
  }, [phase, left])

  const amount = set.reps !== null ? t.dose.reps(set.reps) : set.seconds !== null ? clock(set.seconds) : t.dose.sets(1)
  const which = [set.exerciseCode && t.run.set(set.setNumber, set.sets), set.foot && t.run.foot[set.foot]].filter(Boolean).join('  ·  ')

  if (late && last) {
    return (
      <div className="deck" onClickCapture={notTwice}>
        <ResultBox
          kind={last.measure}
          target={last.target}
          first={last.result ?? lastResult({ ...set, ...last }, run.results.slice(0, -1), logs) ?? last.target ?? 0}
          onSave={(value) => {
            act({ do: 'late', value })
            setLate(false)
          }}
        />
      </div>
    )
  }

  if (phase === 'result' && run.draft) {
    return (
      <div className="deck" onClickCapture={notTwice}>
        <p className="which">{which}</p>
        <ResultBox
          kind={set.measure}
          // The other questions already say what to count.
          hint={['count', 'steps', 'metres'].includes(set.measure) ? score : null}
          target={run.draft.target}
          first={firstNumber(set, run.draft, lastResult(set, run.results, logs))}
          onSave={(value) => act({ do: 'result', value, now: Date.now() })}
        />
      </div>
    )
  }

  const addLate = last && !last.skipped && last.measure !== 'none' && !run.sets[run.results.length - 1].counted && (phase === 'rest' || phase === 'ready')

  return (
    <div className="deck" onClickCapture={notTwice}>
      <p className="which">{phase === 'rest' ? t.run.rest : phase === 'countdown' ? t.run.getReady : which}</p>
      <p className="clock" role="timer">
        {phase === 'ready' ? amount : left !== null ? (phase === 'countdown' ? left : clock(left)) : clock(passed)}
      </p>
      <p className="which">
        {phase === 'rest' ? t.run.next([amount, which].join('  ·  ')) : phase === 'work' || phase === 'countdown' ? amount : ' '}
      </p>
      {phase === 'ready' && (
        <button className="primary" onClick={send('play')}>
          {t.run.play}
        </button>
      )}
      {(phase === 'work' || phase === 'countdown') && (
        <button className="primary" onClick={send('done')} disabled={phase === 'countdown'}>
          {t.run.done}
        </button>
      )}
      {phase === 'rest' && (
        <button className="primary" onClick={send('skipRest')}>
          {t.run.skipRest}
        </button>
      )}
      {addLate ? (
        <button onClick={() => setLate(true)}>{t.run.late}</button>
      ) : phase === 'work' ? (
        <button onClick={send('play')}>{t.run.again}</button>
      ) : null}
      {!set.exerciseCode ? (
        <button onClick={send('skipSet')}>{t.run.skipWarmUp}</button>
      ) : (
        <div className="pair">
          <button onClick={send('skipSet')}>{t.run.skipSet}</button>
          <button onClick={send('skipExercise')}>{t.run.skipExercise}</button>
        </div>
      )}
    </div>
  )
}

/** A result that is being corrected, the clock when it timed one single rep, or the result from last time. */
function firstNumber(set: RunSet, draft: SetResult, before: number | null): number {
  if (draft.result !== null) return draft.result
  if (set.measure === 'time' && set.reps === 1 && draft.tookSeconds !== null) return draft.tookSeconds
  return before ?? draft.target ?? 0
}

function ResultBox({ kind, hint, target, first, onSave }: { kind: MeasureKind; hint?: string | null; target: number | null; first: number; onSave(value: number | null): void }) {
  const [value, setValue] = useState(first)
  const outOf = isOutOf(kind) && target !== null
  return (
    <>
      <p className="ask">{t.run.ask[kind]}</p>
      {hint && <p>{hint}</p>}
      <Stepper
        value={value}
        onChange={setValue}
        by={kind === 'time' ? 0.1 : 1}
        far={!outOf}
        max={outOf ? target : undefined}
        unit={outOf ? t.run.outOf(target) : undefined}
      />
      <button className="primary" onClick={() => onSave(value)}>
        {t.run.save}
      </button>
      <button onClick={() => onSave(null)}>{t.run.noResult}</button>
    </>
  )
}

/** Seconds since a moment. */
function usePassed(since: number, active: boolean): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(timer)
  }, [since, active])
  return Math.max(0, (now - since) / 1000)
}
