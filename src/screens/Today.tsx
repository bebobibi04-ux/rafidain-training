import { useMemo, useState } from 'react'
import { Chips } from '../components/Chips'
import { SessionRow } from '../components/Rows'
import { t } from '../i18n'
import { leftIn, type Progress } from '../lib/activePlan'
import type { Content } from '../lib/content'
import { addDays, dayOf } from '../lib/dates'
import { describeDate, describeEquipment } from '../lib/describe'
import type { Settings, TodayAnswers } from '../lib/model'
import type { PlanTest } from '../lib/planTest'
import type { Activity, Log } from '../lib/results'
import {
  answersFromLogs,
  benchmarkDue,
  decide,
  didPitchOn,
  isComplete,
  pickSession,
  reasonsAgainstPitch,
  warningsFor,
  type Choice,
  type Pick
} from '../lib/today'
import type { TodayState } from '../lib/useToday'
import { weekOf } from '../lib/week'
import { activityName } from './ActivityPage'
import { logName } from './History'

/** How far back a match without details is still asked about, and how far ahead plans are shown. */
const LOOK_BACK_DAYS = 14
const LOOK_AHEAD_DAYS = 7

interface Props {
  today: TodayState
  content: Content
  logs: Log[]
  activities: Activity[]
  settings: Settings
  progress: Progress | null
  test: PlanTest | null
  exportDue: boolean
  onStart(pick: Pick, answers: TodayAnswers): void
}

export function Today({ today, content, logs, activities, settings, progress, test, exportDue, onStart }: Props) {
  const { day } = today
  const known = useMemo(() => answersFromLogs(day, logs, activities), [day, logs, activities])
  const answers = { ...known, ...today.own }
  const [changing, setChanging] = useState(false)
  const doneToday = logs.filter((l) => !l.removed && dayOf(l.startedAt) === day)
  const questions = <Questions answers={answers} known={known} own={today.own} onAnswer={today.answer} />

  return (
    <>
      <h1>{t.tabs.today}</h1>
      {doneToday.map((l) => (
        <p key={l.id}>
          <a href={`#progress/log/${l.id}`}>{t.today.done(logName(l, content))}</a>
        </p>
      ))}
      {isComplete(answers) && !changing ? (
        <>
          <Advice {...{ today, answers, content, logs, progress, onStart }} />
          <button onClick={() => setChanging(true)}>{t.today.change}</button>
        </>
      ) : (
        <>
          <p className="muted">{changing ? t.today.changing : t.today.intro}</p>
          {questions}
          {changing && isComplete(answers) && (
            <button className="primary" onClick={() => setChanging(false)}>
              {t.today.show}
            </button>
          )}
        </>
      )}
      <WeekPanel day={day} logs={logs} settings={settings} />
      {progress && <PlanPanel progress={progress} test={test} />}
      <Activities day={day} activities={activities} />
      {exportDue && (
        <section className="panel">
          <p>{t.backup.due}</p>
          <a className="button" href="#more">
            {t.backup.open}
          </a>
        </section>
      )}
    </>
  )
}

interface QuestionProps {
  answers: Partial<TodayAnswers>
  known: Partial<TodayAnswers>
  own: Partial<TodayAnswers>
  onAnswer(fields: Partial<TodayAnswers>): void
}

function Questions({ answers, known, own, onAnswer }: QuestionProps) {
  const text = t.today
  function ask<K extends keyof TodayAnswers>(key: K, options: TodayAnswers[K][], label: (value: string) => string) {
    const value = answers[key]
    const fromLog = known[key] !== undefined && own[key] === undefined
    return (
      <Chips
        title={fromLog ? `${text.ask[key]} ${text.fromLog}` : text.ask[key]}
        single
        options={options.map(String)}
        label={label}
        chosen={value === undefined ? [] : [String(value)]}
        onChange={([chosen]) => onAnswer({ [key]: options.find((o) => String(o) === chosen) })}
      />
    )
  }
  const yesNo = (value: string) => (value === 'true' ? text.yes : text.no)
  return (
    <div className="questions">
      {ask('body', ['fresh', 'okay', 'tired', 'pain'], (v) => text.body[v as 'fresh'])}
      {ask('matchTomorrow', [true, false], yesNo)}
      {ask('heavyYesterday', [true, false], yesNo)}
      {ask('pitchOpen', [true, false], (v) => (v === 'true' ? text.yes : text.onlyTunnel))}
      {ask('minutes', [15, 25, 40], (v) => text.minutes[Number(v) as 15])}
    </div>
  )
}

interface AdviceProps extends Omit<Props, 'activities' | 'settings' | 'exportDue' | 'test'> {
  answers: TodayAnswers
}

function Advice({ today, answers, content, logs, progress, onStart }: AdviceProps) {
  const text = t.today
  const pitchYesterday = didPitchOn(addDays(today.day, -1), logs)
  const advised = decide(answers, pitchYesterday)
  const choice = today.picked ?? advised
  const reasons = reasonsAgainstPitch(answers, pitchYesterday)
    .map((r) => text.reason[r])
    .join(', ')
  const picked = pickSession(choice, answers, content, logs, progress)
  // Not when he picks a pitch session against the advice: being tired would spoil the comparison.
  const benchmark = choice === 'pitch' && advised === 'pitch' ? benchmarkDue(today.day, content, logs) : null
  const others = (['pitch', 'tunnel', 'mini', 'rest'] as Choice[]).filter((c) => c !== choice)

  return (
    <section className="advice">
      <h2>{text.choice[choice]}</h2>
      {choice === advised ? (
        <p>{text.why[choice](reasons)}</p>
      ) : (
        warningsFor(choice, answers, pitchYesterday).map((w) => (
          <p className="warning" role="alert" key={w}>
            {text.warning[w](reasons)}
          </p>
        ))
      )}
      {picked && (
        <>
          <a className="today-session" href={`#library/session/${picked.session.code}`}>
            <span className="code">{picked.session.code}</span>
            <strong>{picked.session.name}</strong>
            <span>{picked.session.focus}</span>
            <small>
              {[
                picked.fromPlan && progress ? text.fromPlan(progress.plan.name) : null,
                picked.short ? t.session.short(picked.session.shortVersion!.minutes) : t.minutes(picked.session.minutes),
                t.place[picked.session.surface],
                describeEquipment(picked.session.equipment)
              ]
                .filter(Boolean)
                .join('  ·  ')}
            </small>
          </a>
          <button className="primary" onClick={() => onStart(picked, answers)}>
            {t.session.start}
          </button>
        </>
      )}
      {!picked && choice !== 'rest' && <p>{text.nothing}</p>}
      {benchmark && (
        <p>
          <a href={`#library/session/${benchmark.session.code}`}>{text.benchmark}</a>{' '}
          <span className="muted">{benchmark.weeks === 'never' ? text.benchmarkNever : text.benchmarkWeeks(benchmark.weeks)}</span>
        </p>
      )}
      <p className="muted">{text.pick}</p>
      <div className="choices three">
        {others.map((c) => (
          <button key={c} onClick={() => today.pick(c === advised ? null : c)}>
            {text.short[c]}
          </button>
        ))}
      </div>
    </section>
  )
}

function WeekPanel({ day, logs, settings }: { day: string; logs: Log[]; settings: Settings }) {
  const week = useMemo(() => weekOf(day, logs, settings), [day, logs, settings])
  const text = t.week
  return (
    <section className="panel week">
      <h2>{text.title}</h2>
      <p className="big">{text.count(week.done.length, week.goal)}</p>
      <div className="pips" aria-hidden="true">
        {Array.from({ length: Math.max(week.goal, week.done.length) }, (_, i) => (
          <span key={i} className={i < week.done.length ? 'filled' : ''} />
        ))}
      </div>
      <p className="muted">
        {[week.done.length >= week.goal && text.reached, text.streak(week.streak), week.frozen && text.frozen].filter(Boolean).join('  ·  ')}
      </p>
    </section>
  )
}

function PlanPanel({ progress, test }: { progress: Progress; test: PlanTest | null }) {
  const { plan, week, slots, finished } = progress
  const must = slots.filter((s) => s.must)
  const next = leftIn(progress)[0]
  return (
    <section className="plan-now">
      <h2>
        <a href={`#library/plan/${plan.code}`}>{plan.name}</a>
      </h2>
      {test?.due && (
        <p>
          <a href={`#library/plan/${plan.code}`}>{t.planTest.today[test.due]}</a> <span className="muted">{plan.test.metric}</span>
        </p>
      )}
      {finished ? (
        <p>{t.plan.finished}</p>
      ) : (
        <>
          <p className="muted">
            {t.plan.position(week + 1, plan.weeks.length)}. {t.plan.mustDone(must.filter((s) => s.doneBy).length, must.length)}
          </p>
          <h3>{next ? t.plan.next : week + 1 === plan.weeks.length ? t.plan.finished : t.plan.weekDone}</h3>
          {next && (
            <ul className="rows">
              <SessionRow session={next.session} />
            </ul>
          )}
        </>
      )}
    </section>
  )
}

function Activities({ day, activities }: { day: string; activities: Activity[] }) {
  const text = t.activity
  const near = activities
    .filter((a) => !a.removed && (a.date > day ? a.date <= addDays(day, LOOK_AHEAD_DAYS) : a.minutes === null && a.date >= addDays(day, -LOOK_BACK_DAYS)))
    .reverse()
  return (
    <section>
      <a className="button" href="#today/activity">
        <span aria-hidden="true">+</span>&nbsp;{text.add}
      </a>
      <ul className="rows">
        {near.map((a) => (
          <li key={a.id}>
            <a className="row plain" href={`#progress/activity/${a.id}`}>
              <span className="row-text">
                <strong>{activityName(a)}</strong>
                <small>
                  {describeDate(a.date)}
                  {a.date <= day && `  ·  ${text.fill}`}
                </small>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
