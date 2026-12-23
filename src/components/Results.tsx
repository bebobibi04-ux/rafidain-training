import { useMemo } from 'react'
import { t } from '../i18n'
import { describeDate, describeResult, describeScore } from '../lib/describe'
import { linesOf, type Log } from '../lib/results'
import { trendsOf } from '../lib/trends'
import { TrendChart } from './Trend'

const LATEST = 4

/** Everything the logs know about one exercise: week by week, the best and the latest, and the notes. */
export function Results({ code, logs }: { code: string; logs: Log[] }) {
  const lines = useMemo(() => linesOf(code, logs), [code, logs])
  const trends = useMemo(() => trendsOf(code, logs), [code, logs])
  const notes = logs.filter((l) => !l.removed && l.note && l.sets.some((s) => s.exerciseCode === code && !s.skipped)).slice(0, LATEST)
  return (
    <>
      {trends.length > 0 && <h2>{t.exercise.results}</h2>}
      {trends.map(({ measure, seconds, feet, percent, weeks }) => (
        <section key={`${measure}${seconds}${percent}${feet}`}>
          <h3>{t.trend.title(t.trend.measure[measure], seconds, feet.length === 1 && feet[0] ? t.run.foot[feet[0]] : null)}</h3>
          <TrendChart
            weeks={weeks}
            feet={feet}
            max={percent ? 100 : undefined}
            format={(v) => (percent ? `${Math.round(v)}%` : describeResult(measure === 'time' || measure === 'metres' ? measure : 'none', v))}
          />
        </section>
      ))}
      {lines.map(({ foot, latest, best }, i) => (
        <section className="line" key={i}>
          <h3>
            {foot ? t.run.foot[foot] : t.measure[best.measure]}
            <span className="code">{t.exercise.best(describeScore(best))}</span>
          </h3>
          <ul>
            {latest.slice(0, LATEST).map(({ at, score }, n) => (
              <li key={n}>
                {describeDate(at)}: {describeScore(score)}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {notes.length > 0 && (
        <>
          <h2>{t.exercise.notes}</h2>
          <ul>
            {notes.map((l) => (
              <li key={l.id}>
                {describeDate(l.startedAt)}: {l.note}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
