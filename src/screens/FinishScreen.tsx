import { useState } from 'react'
import { Stepper } from '../components/Stepper'
import { t } from '../i18n'
import type { Content } from '../lib/content'
import type { Action, Finish, Run } from '../lib/run'

interface Props {
  run: Run
  content: Content
  act(action: Action): void
  onSave(): Promise<void>
  onDiscard(): void
}

export function FinishScreen({ run, content, act, onSave, onDiscard }: Props) {
  const text = t.finish
  const [asking, setAsking] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const { finish: f } = run
  const fill = (fields: Partial<Finish>) => act({ do: 'fill', fields })
  const session = run.sessionCode ? content.session.get(run.sessionCode) : undefined
  const missing = run.sets.length - run.results.length

  async function save() {
    setSaving(true)
    setFailed(false)
    try {
      await onSave()
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <article className="finish">
      <h1>{text.title}</h1>
      <p>{session?.name ?? run.sets[0].label}</p>
      {missing > 0 && <p className="muted">{text.early(missing)}</p>}

      <h2>{text.time}</h2>
      <p className="muted">
        {text.measured(Math.round(((run.finishedAt ?? run.since) - run.startedAt) / 60_000))}{' '}
        {run.plannedMinutes !== null && text.planned(run.plannedMinutes)}
      </p>
      <Stepper value={f.minutes} onChange={(minutes) => fill({ minutes })} min={1} max={300} unit="min" />

      <h2>{text.rpe}</h2>
      <p className="muted">{text.rpeEnds}</p>
      <div className="choices ten">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button key={n} aria-pressed={f.rpe === n} onClick={() => fill({ rpe: f.rpe === n ? null : n })}>
            {n}
          </button>
        ))}
      </div>

      <h2>{text.feeling}</h2>
      <div className="choices five">
        {([1, 2, 3, 4, 5] as const).map((n) => (
          <button key={n} aria-pressed={f.feeling === n} onClick={() => fill({ feeling: f.feeling === n ? null : n })}>
            {text.feelings[n]}
          </button>
        ))}
      </div>

      <label>
        {text.note}
        <textarea rows={3} value={f.note} onChange={(e) => fill({ note: e.target.value })} />
      </label>
      <label>
        {text.pains}
        <input value={f.pains} onChange={(e) => fill({ pains: e.target.value })} />
      </label>

      {session && (
        <>
          <h2>{text.verdict}</h2>
          <div className="choices three">
            {(['keep', 'change', 'hide'] as const).map((choice) => (
              <button key={choice} aria-pressed={f.choice === choice} onClick={() => fill({ choice: f.choice === choice ? null : choice })}>
                {text.choices[choice]}
              </button>
            ))}
          </div>
          {f.choice === 'hide' && <p className="muted">{text.hideHint}</p>}
          {(f.choice === 'change' || f.choice === 'hide') && (
            <label>
              {f.choice === 'change' ? text.why : text.whyHide}
              <textarea rows={2} value={f.why} onChange={(e) => fill({ why: e.target.value })} />
            </label>
          )}
        </>
      )}

      {failed && (
        <p className="bad" role="alert">
          {text.failed}
        </p>
      )}
      <button className="primary" disabled={saving} onClick={() => void save()}>
        {text.save}
      </button>
      <button onClick={() => act({ do: 'undo', now: Date.now() })}>{text.back}</button>
      {asking ? (
        <div className="panel" role="alert">
          <p>{text.sure}</p>
          <button className="danger" onClick={onDiscard}>
            {text.yes}
          </button>
          <button onClick={() => setAsking(false)}>{text.no}</button>
        </div>
      ) : (
        <button className="quiet" onClick={() => setAsking(true)}>
          {text.discard}
        </button>
      )}
    </article>
  )
}
