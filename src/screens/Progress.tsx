import { useMemo } from 'react'
import { BackButton } from '../components/BackButton'
import { Meter } from '../components/Meter'
import { ExerciseRow, SessionRow } from '../components/Rows'
import { TrendChart } from '../components/Trend'
import { Results } from '../components/Results'
import { t } from '../i18n'
import { BADGES, badgesOf } from '../lib/badges'
import { visible, type Content, type Item } from '../lib/content'
import { addDays, type Day } from '../lib/dates'
import { describeDate, describeScore } from '../lib/describe'
import type { ActivityLog, Exercise, Settings, Skill } from '../lib/model'
import { compareAll, scoresOf, type Activity, type Log } from '../lib/results'
import { ratingTrend, type Rating } from '../lib/trends'
import { weekOf } from '../lib/week'
import { levelOf, minutesSince, type Xp } from '../lib/xp'
import { exerciseName, LogList } from './History'

const VIEWS = ['levels', 'results', 'history'] as const
export type ProgressView = (typeof VIEWS)[number]

const MINUTES_DAYS = 28
const LATEST_RECORDS = 5

interface Props {
  view: ProgressView
  onView(view: ProgressView): void
  today: Day
  logs: Log[]
  activities: Activity[]
  content: Content
  settings: Settings
  xp: Xp
}

export function Progress({ view, onView, ...all }: Props) {
  return (
    <>
      <h1>{t.tabs.progress}</h1>
      <div className="segments" role="tablist">
        {VIEWS.map((name) => (
          <button key={name} role="tab" aria-selected={name === view} onClick={() => onView(name)}>
            {t.progress.views[name]}
          </button>
        ))}
      </div>
      {view === 'levels' && <Levels {...all} />}
      {view === 'results' && <AllResults {...all} />}
      {view === 'history' && <LogList {...all} />}
    </>
  )
}

type Part = Omit<Props, 'view' | 'onView'>

function Levels({ today, logs, content, settings, xp }: Part) {
  const text = t.progress
  const total = levelOf(xp.total, 'total')
  const { streak } = useMemo(() => weekOf(today, logs, settings), [today, logs, settings])
  const badges = useMemo(() => badgesOf(today, logs, settings), [today, logs, settings])
  const minutes = useMemo(() => minutesSince(addDays(today, 1 - MINUTES_DAYS), logs, xp), [today, logs, xp])
  // Videos come later, so there is nothing that could give this level anything yet.
  const skills = visible(content.skill).filter((s) => s.group !== 'learn')
  return (
    <>
      <section className="panel">
        <p className="hero">{text.level(total.level)}</p>
        <Meter level={total} />
        <p className="muted">{text.toNext(Math.ceil(total.cost - total.into), total.level + 1)}</p>
        <p>{[text.xp(xp.total), t.week.streak(streak)].join('  ·  ')}</p>
      </section>

      <h2 className="theme">{text.skills}</h2>
      <ul className="rows">
        {skills.map((s) => {
          const level = levelOf(xp.skills.get(s.code) ?? 0, 'skill')
          return (
            <li key={s.code}>
              <a className="row plain" href={`#progress/skill/${s.code}`}>
                <span className="skill">
                  <strong>{s.name}</strong>
                  <span>{text.level(level.level)}</span>
                </span>
                <Meter level={level} />
                <small className="muted">{text.minutes(Math.round(minutes.get(s.code) ?? 0))}</small>
              </a>
            </li>
          )
        })}
      </ul>

      <h2 className="theme">{text.badges}</h2>
      <ul className="badges">
        {BADGES.map((badge) => {
          const day = badges.get(badge)
          return (
            <li key={badge} className={day ? 'earned' : ''}>
              <span aria-hidden="true">{day ? '★' : '☆'}</span>
              <span>
                <strong>{text.badge[badge][0]}</strong>
                <small>{day ? describeDate(day) : text.badge[badge][1]}</small>
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

const RATINGS = ['aerial', 'ground_duels', 'positioning', 'build_up', 'scanning', 'communication'] satisfies (keyof ActivityLog['ratings'])[]

function AllResults({ logs, activities, content }: Part) {
  const text = t.progress
  const exercises = useMemo(() => {
    const seen = new Map<string, { log: Log; times: number }>()
    for (const log of logs) {
      if (log.removed) continue
      for (const code of new Set(scoresOf(log).map((s) => s.exerciseCode))) {
        const old = seen.get(code)
        seen.set(code, { log: old?.log ?? log, times: (old?.times ?? 0) + 1 })
      }
    }
    return [...seen]
  }, [logs])
  const records = useMemo(() => {
    const compared = compareAll(logs)
    return logs
      .filter((l) => !l.removed)
      .flatMap((log) => compared.get(log.id)!.filter((s) => s.record).map((score) => ({ log, score })))
      .slice(0, LATEST_RECORDS)
  }, [logs])
  const benchmark = visible(content.session).find((s) => s.type === 'benchmark')
  const ratings = useMemo(
    () => RATINGS.map((rating) => ({ rating, weeks: ratingTrend(rating, activities) })).filter((r) => r.weeks.length),
    [activities]
  )
  return (
    <>
      {records.length > 0 && (
        <>
          <h2 className="theme">{text.records}</h2>
          <ul className="rows">
            {records.map(({ log, score }, i) => (
              <li key={i}>
                <a className="row" href={`#progress/log/${log.id}`}>
                  <span className="code">{score.exerciseCode}</span>
                  <span className="row-text">
                    <strong>
                      {score.foot && `${t.run.foot[score.foot]}: `}
                      {describeScore(score)}
                    </strong>
                    <small>{[exerciseName(score.exerciseCode, content), describeDate(log.startedAt)].join('  ·  ')}</small>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      {benchmark && (
        <>
          <h2 className="theme">{benchmark.name}</h2>
          <ul className="rows">
            <SessionRow session={benchmark} />
          </ul>
        </>
      )}
      <h2 className="theme">{text.exercises}</h2>
      {!exercises.length && <p className="muted">{text.noResults}</p>}
      <ul className="rows">
        {exercises.map(([code, { log, times }]) => (
          <li key={code}>
            <a className="row" href={`#progress/exercise/${code}`}>
              <span className="code">{code}</span>
              <span className="row-text">
                <strong>{exerciseName(code, content)}</strong>
                <span>
                  {scoresOf(log)
                    .filter((s) => s.exerciseCode === code)
                    .map((s) => [s.foot && t.run.foot[s.foot], describeScore(s)].filter(Boolean).join(': '))
                    .join('  ·  ')}
                </span>
                <small>{[describeDate(log.startedAt), text.times(times)].join('  ·  ')}</small>
              </span>
            </a>
          </li>
        ))}
      </ul>
      {ratings.length > 0 && (
        <>
          <h2 className="theme">{text.ratings}</h2>
          <p className="muted">{text.ratingsHint}</p>
          {ratings.map(({ rating, weeks }) => (
            <section key={rating}>
              <h3>{t.activity.rating[rating as Rating]}</h3>
              <TrendChart weeks={weeks} feet={[null]} max={5} format={(v) => String(Math.round(v * 10) / 10)} />
            </section>
          ))}
        </>
      )}
    </>
  )
}

export function ResultsPage({ exercise, logs }: { exercise: Item<Exercise>; logs: Log[] }) {
  return (
    <article>
      <BackButton />
      <p className="code">{exercise.code}</p>
      <h1>{exercise.name}</h1>
      <p>
        <a href={`#library/exercise/${exercise.code}`}>{t.progress.openExercise}</a>
      </p>
      <Results code={exercise.code} logs={logs} />
    </article>
  )
}

export function SkillPage({ skill, today, logs, content, xp }: { skill: Item<Skill>; today: Day; logs: Log[]; content: Content; xp: Xp }) {
  const text = t.progress
  const level = levelOf(xp.skills.get(skill.code) ?? 0, 'skill')
  const minutes = (days: number) => Math.round(minutesSince(addDays(today, 1 - days), logs, xp).get(skill.code) ?? 0)
  const trainedBy = visible(content.exercise).filter((e) => e.skills.primary === skill.code)
  return (
    <article>
      <BackButton />
      <h1>{skill.name}</h1>
      <p>{skill.covers}</p>
      <section className="panel">
        <p className="hero">{text.level(level.level)}</p>
        <Meter level={level} />
        <p className="muted">{text.toNext(Math.ceil(level.cost - level.into), level.level + 1)}</p>
        <p>{text.minutes(minutes(MINUTES_DAYS))}</p>
      </section>
      {skill.alone && (
        <>
          <h2>{text.alone}</h2>
          <p>{skill.alone}</p>
        </>
      )}
      {trainedBy.length > 0 && (
        <>
          <h2>{text.trainedBy}</h2>
          <ul className="rows">
            {trainedBy.map((e) => (
              <ExerciseRow key={e.code} exercise={e} />
            ))}
          </ul>
        </>
      )}
    </article>
  )
}
