import { useMemo, useState } from 'react'
import { t } from '../i18n'
import { benchmarkLines } from '../lib/benchmark'
import { changeDistances, type Item } from '../lib/content'
import { describeDay } from '../lib/describe'
import { dayOf } from '../lib/dates'
import type { Session } from '../lib/model'
import type { Log, Score } from '../lib/results'

/** Short, because three of them stand beside each other. What is counted is written under the name. */
const short = (s: Score | null) => (s ? `${Math.round(s.value * 10) / 10}${s.target === null ? '' : `/${s.target}`}` : '–')

export function BenchmarkResults({ session, logs }: { session: Session; logs: Log[] }) {
  const text = t.benchmark
  const lines = useMemo(() => benchmarkLines(session, logs), [session, logs])
  if (!lines.length) return <p className="muted">{text.none}</p>
  const compared = lines.filter((l) => l.before && !l.moved)
  return (
    <>
      <h2>{text.results}</h2>
      {compared.length > 0 && <p>{text.better(compared.filter((l) => l.better).length, compared.length)}</p>}
      <table className="compare">
        <thead>
          <tr>
            <th>{text.test}</th>
            <th>{text.first}</th>
            <th>{text.before}</th>
            <th>{text.latest}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i}>
              <td>
                {l.label}
                <small className="muted">{[l.latest.foot && t.run.foot[l.latest.foot], l.score, describeDay(dayOf(l.latestAt))].filter(Boolean).join('  ·  ')}</small>
                {l.moved && <small className="muted">{text.moved}</small>}
              </td>
              <td>{short(l.first)}</td>
              <td>{short(l.before)}</td>
              <td>
                <strong>{short(l.latest)}</strong>
                {l.better !== null && <small>{l.better ? text.up : text.down}</small>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

/** The distances are chosen once, after the first time, and then stay the same. */
export function BenchmarkDistances({ session, onSaved }: { session: Item<Session>; onSaved(): void }) {
  const text = t.benchmark
  const [changed, setChanged] = useState<Record<string, string>>({})
  const blocks = session.blocks.flatMap((block, i) => (block.distance ? [{ block, i }] : []))
  const save = () => {
    const filled = Object.fromEntries(Object.entries(changed).flatMap(([i, d]) => (d.trim() ? [[i, d.trim()]] : [])))
    void changeDistances(session.code, filled).then(() => {
      setChanged({})
      onSaved()
    })
  }
  return (
    <details>
      <summary>{text.distances}</summary>
      <p className="muted">{text.distancesHint}</p>
      {blocks.map(({ block, i }) => (
        <label key={i}>
          {[block.label, block.score].filter(Boolean).join('. ')}
          <textarea rows={2} value={changed[i] ?? block.distance!} onChange={(e) => setChanged({ ...changed, [i]: e.target.value })} />
        </label>
      ))}
      <button disabled={!Object.keys(changed).length} onClick={save}>
        {text.saveDistances}
      </button>
    </details>
  )
}
