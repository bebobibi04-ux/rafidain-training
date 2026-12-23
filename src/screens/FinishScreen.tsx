import { useState } from 'react'
import { HowItWent } from '../components/HowItWent'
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
      <p>{session?.name ?? (run.planTest ? t.planTest.logName(content.plan.get(run.planTest.plan)?.name ?? '') : run.sets[0].label)}</p>
      {missing > 0 && <p className="muted">{text.early(missing)}</p>}

      <HowItWent
        value={f}
        onChange={fill}
        clock={
          <>
            {text.measured(Math.round(((run.finishedAt ?? run.since) - run.startedAt) / 60_000))}{' '}
            {run.plannedMinutes !== null && text.planned(run.plannedMinutes)}
          </>
        }
      />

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
