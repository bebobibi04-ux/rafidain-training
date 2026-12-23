import { useMemo } from 'react'
import { BackButton } from '../components/BackButton'
import { Calendar } from '../components/Calendar'
import { t } from '../i18n'
import type { Content } from '../lib/content'
import { dayOf, type Day } from '../lib/dates'
import { saveRow } from '../lib/db'
import { describeDate, describeResult, describeScore } from '../lib/describe'
import type { SessionLog } from '../lib/model'
import { compare, type Activity, type Log } from '../lib/results'
import type { LogXp } from '../lib/xp'
import { activityName } from './ActivityPage'
import { Fact } from './ExercisePage'

export const exerciseName = (code: string, content: Content) => content.exercise.get(code)?.name ?? code

export function logName(log: Log, content: Content): string {
  if (log.sessionCode) return content.session.get(log.sessionCode)?.name ?? log.sessionCode
  if (log.planTest) return t.planTest.logName(content.plan.get(log.planTest.plan)?.name ?? log.planTest.plan)
  return t.log.free(log.sets[0] ? exerciseName(log.sets[0].exerciseCode, content) : '')
}

interface Entry {
  id: string
  day: Day
  at: string
  removed: boolean
  to: string
  code: string
  name: string
  facts: (string | number | false | null)[]
}

export function LogList({ today, logs, activities, content }: { today: Day; logs: Log[]; activities: Activity[]; content: Content }) {
  const entries: Entry[] = [
    ...logs.map((l) => ({
      id: l.id,
      day: dayOf(l.startedAt),
      at: `${dayOf(l.startedAt)} ${l.startedAt}`,
      removed: l.removed,
      to: `log/${l.id}`,
      code: l.sessionCode ?? l.planTest?.plan ?? l.sets[0]?.exerciseCode ?? '',
      name: logName(l, content),
      facts: [describeDate(l.startedAt), t.minutes(l.confirmedMinutes), t.place[l.surface], l.rpe && `RPE ${l.rpe}`]
    })),
    ...activities.map((a) => ({
      id: a.id,
      day: a.date,
      at: a.date,
      removed: a.removed,
      to: `activity/${a.id}`,
      code: '',
      name: activityName(a),
      facts: [describeDate(a.date), a.date > today && t.activity.planned, a.minutes !== null && t.minutes(a.minutes), a.rpe && `RPE ${a.rpe}`]
    }))
  ].sort((a, b) => b.at.localeCompare(a.at))
  const removed = entries.filter((e) => e.removed)
  const kept = entries.filter((e) => !e.removed)
  return (
    <>
      <Calendar today={today} marks={kept.map((e) => ({ day: e.day, kind: e.to.startsWith('log/') ? 'session' : 'activity' }))}>
        {(day) => <Entries entries={kept.filter((e) => e.day === day)} />}
      </Calendar>
      <h2 className="theme">{t.log.list}</h2>
      <Entries entries={kept} />
      {removed.length > 0 && (
        <details>
          <summary>{t.log.removedList(removed.length)}</summary>
          <Entries entries={removed} />
        </details>
      )}
    </>
  )
}

function Entries({ entries }: { entries: Entry[] }) {
  return (
    <ul className="rows">
      {entries.map((e) => (
        <li key={e.id}>
          <a className="row" href={`#progress/${e.to}`}>
            <span className="code">{e.code}</span>
            <span className="row-text">
              <strong>{e.name}</strong>
              <small>{e.facts.filter(Boolean).join('  ·  ')}</small>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

interface LogPageProps {
  log: Log
  logs: Log[]
  /** Null when the log is taken out, because then it gives nothing. */
  xp: LogXp | null
  waiting: boolean
  content: Content
  onSaved(): void
}

export function LogPage({ log, logs, xp, waiting, content, onSaved }: LogPageProps) {
  const text = t.log
  const scores = useMemo(() => compare(log, logs), [log, logs])
  const blocks = [...Map.groupBy(log.sets, (s) => s.blockIndex).values()]

  function setRemoved(removed: boolean) {
    const { id, removed: _, ...data } = log
    void saveRow(id, 'session_log', data satisfies SessionLog, removed).then(onSaved)
  }

  return (
    <article>
      <BackButton />
      <h1>{logName(log, content)}</h1>
      <p className="muted">
        {[describeDate(log.startedAt), t.place[log.surface], log.shortVersion && text.short].filter(Boolean).join('  ·  ')}
      </p>
      {waiting && <p>{text.waiting}</p>}
      {log.removed && (
        <section className="panel">
          <p>{text.removed}</p>
          <button onClick={() => setRemoved(false)}>{text.putBack}</button>
        </section>
      )}

      {xp && <Earned xp={xp} content={content} />}

      <ol className="blocks">
        {blocks.map((sets) => {
          const { blockIndex, exerciseCode, measure } = sets[0]
          const mine = scores.filter((s) => s.blockIndex === blockIndex)
          const done = sets.filter((s) => !s.skipped)
          const each = sets.map((s) => (s.skipped ? text.skipped : s.result === null ? '–' : describeResult(measure === 'time' ? 'time' : 'none', s.result)))
          return (
            <li key={blockIndex}>
              <h3>
                <a href={`#library/exercise/${exerciseCode}`}>
                  {exerciseName(exerciseCode, content)} <span className="code">{exerciseCode}</span>
                </a>
              </h3>
              {mine.map((s) => (
                <p key={String(s.foot)}>
                  {s.foot && `${t.run.foot[s.foot]}: `}
                  <strong>{describeScore(s)}</strong>
                  {s.record && <span className="badge">{text.record}</span>}{' '}
                  <span className="muted">{s.last ? text.last(describeScore(s.last)) : text.first}</span>
                </p>
              ))}
              <p className="muted">
                {text.setsDone(done.length, sets.length)}
                {mine.length > 0 && sets.length > 1 && `. ${text.eachSet(each.join(', '))}`}
              </p>
            </li>
          )
        })}
      </ol>

      <dl className="facts">
        <Fact name={text.time}>
          {log.plannedMinutes === null ? t.minutes(log.confirmedMinutes) : text.timePlanned(log.confirmedMinutes, log.plannedMinutes)}
        </Fact>
        {log.rpe !== null && <Fact name={text.rpe}>{text.outOfTen(log.rpe)}</Fact>}
        {log.feeling !== null && <Fact name={text.feeling}>{t.finish.feelings[log.feeling as 1 | 2 | 3 | 4 | 5]}</Fact>}
        {log.note && <Fact name={text.note}>{log.note}</Fact>}
        {log.pains && <Fact name={text.pains}>{log.pains}</Fact>}
        {log.verdict && (
          <Fact name={text.verdict}>
            {t.finish.choices[log.verdict.choice]}
            {log.verdict.why && `. ${log.verdict.why}`}
          </Fact>
        )}
        {log.headers > 0 && <Fact name={text.headers}>{log.headers}</Fact>}
        {log.longBalls > 0 && <Fact name={text.longBalls}>{log.longBalls}</Fact>}
      </dl>
      {!log.removed && (
        <>
          <a className="button" href={`#progress/edit/${log.id}`}>
            {text.edit}
          </a>
          <button className="quiet" onClick={() => setRemoved(true)}>
            {text.remove}
          </button>
          <p className="muted">{text.removeHint}</p>
        </>
      )}
    </article>
  )
}

/** What the session gave, and where it went. */
function Earned({ xp, content }: { xp: LogXp; content: Content }) {
  const text = t.xp
  const name = (code: string) => content.skill.get(code)?.name ?? code
  const parts = (['time', 'sets', 'quality', 'records', 'weekGoal'] as const).filter((part) => xp[part] > 0)
  return (
    <section className="panel">
      <p className="hero">{text.gained(xp.total)}</p>
      <p className="muted">{parts.map((part) => text.part[part](xp[part])).join('  ·  ')}</p>
      {xp.levelUps.map(({ code, level }) => (
        <p key={String(code)}>
          <span className="badge first">{t.progress.level(level)}</span> {code ? name(code) : text.inTotal}
        </p>
      ))}
      {xp.skills.size > 0 && (
        <table>
          <tbody>
            {[...xp.skills]
              .sort((a, b) => b[1] - a[1])
              .map(([code, gained]) => (
                <tr key={code}>
                  <td>{name(code)}</td>
                  <td>{text.gained(Math.round(gained))}</td>
                </tr>
              ))}
          </tbody>
        </table>
      )}
      {xp.skills.has('left_foot') && <p className="muted">{text.leftHint}</p>}
    </section>
  )
}
