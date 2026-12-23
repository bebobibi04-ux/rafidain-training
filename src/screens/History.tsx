import { useMemo } from 'react'
import { BackButton } from '../components/BackButton'
import { t } from '../i18n'
import type { Content } from '../lib/content'
import { dayOf } from '../lib/dates'
import { saveRow } from '../lib/db'
import { describeDate, describeResult, describeScore } from '../lib/describe'
import type { SessionLog } from '../lib/model'
import { compare, type Activity, type Log } from '../lib/results'
import { activityName } from './ActivityPage'
import { Fact } from './ExercisePage'

const exerciseName = (code: string, content: Content) => content.exercise.get(code)?.name ?? code

export function logName(log: Log, content: Content): string {
  if (log.sessionCode) return content.session.get(log.sessionCode)?.name ?? log.sessionCode
  return t.log.free(log.sets[0] ? exerciseName(log.sets[0].exerciseCode, content) : '')
}

interface Entry {
  id: string
  at: string
  removed: boolean
  to: string
  code: string
  name: string
  facts: (string | number | false | null)[]
}

export function LogList({ logs, activities, content }: { logs: Log[]; activities: Activity[]; content: Content }) {
  const today = dayOf(Date.now())
  const entries: Entry[] = [
    ...logs.map((l) => ({
      id: l.id,
      at: `${dayOf(l.startedAt)} ${l.startedAt}`,
      removed: l.removed,
      to: `log/${l.id}`,
      code: l.sessionCode ?? l.sets[0]?.exerciseCode ?? '',
      name: logName(l, content),
      facts: [describeDate(l.startedAt), t.minutes(l.confirmedMinutes), t.place[l.surface], l.rpe && `RPE ${l.rpe}`]
    })),
    ...activities.map((a) => ({
      id: a.id,
      at: a.date,
      removed: a.removed,
      to: `activity/${a.id}`,
      code: '',
      name: activityName(a),
      facts: [describeDate(a.date), a.date > today && t.activity.planned, a.minutes !== null && t.minutes(a.minutes), a.rpe && `RPE ${a.rpe}`]
    }))
  ].sort((a, b) => b.at.localeCompare(a.at))
  const removed = entries.filter((e) => e.removed)
  return (
    <>
      <h2 className="theme">{t.log.list}</h2>
      <Entries entries={entries.filter((e) => !e.removed)} />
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

export function LogPage({ log, logs, waiting, content, onSaved }: { log: Log; logs: Log[]; waiting: boolean; content: Content; onSaved(): void }) {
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
          <button className="quiet" onClick={() => setRemoved(true)}>
            {text.remove}
          </button>
          <p className="muted">{text.removeHint}</p>
        </>
      )}
    </article>
  )
}
