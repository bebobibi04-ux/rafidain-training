import { useRef, useState } from 'react'
import { BackButton } from '../components/BackButton'
import { HowItWent, type HowItWentFields } from '../components/HowItWent'
import { t } from '../i18n'
import type { Content } from '../lib/content'
import { saveRow } from '../lib/db'
import type { SessionLog, SetResult } from '../lib/model'
import type { Log } from '../lib/results'
import { loadOf } from '../lib/run'
import { exerciseName, logName } from './History'

/** Corrects a log: what was done, the results and how it felt. When it was and which session it was stay as they are. */
export function LogEdit({ log, content, onSaved }: { log: Log; content: Content; onSaved(): void }) {
  const text = t.log
  const [sets, setSets] = useState(log.sets)
  const [how, setHow] = useState<HowItWentFields>({
    minutes: log.confirmedMinutes,
    rpe: log.rpe,
    feeling: log.feeling,
    note: log.note ?? '',
    pains: log.pains ?? ''
  })
  const [failed, setFailed] = useState(false)
  const saving = useRef(false)
  const change = (i: number, fields: Partial<SetResult>) => setSets(sets.map((s, n) => (n === i ? { ...s, ...fields } : s)))

  async function save() {
    // A second tap would go back two pages.
    if (saving.current) return
    saving.current = true
    setFailed(false)
    const { id, removed, ...old } = log
    const otherSets = sets.some((s, i) => s.skipped !== log.sets[i].skipped)
    const data: SessionLog = {
      ...old,
      sets,
      // Left alone when the same sets were done, because the library can have changed since then.
      ...(otherSets && loadOf(sets, content.exercise)),
      confirmedMinutes: how.minutes,
      rpe: how.rpe,
      feeling: how.feeling,
      note: how.note.trim() || null,
      pains: how.pains.trim() || null
    }
    try {
      await saveRow(id, 'session_log', data, removed)
      onSaved()
    } catch {
      saving.current = false
      setFailed(true)
    }
  }

  const blocks = [...Map.groupBy(sets.map((set, i) => ({ set, i })), ({ set }) => set.blockIndex).values()]
  return (
    <article className="finish">
      <BackButton />
      <h1>{logName(log, content)}</h1>
      <p className="muted">{text.editHint}</p>
      {blocks.map((block) => (
        <section key={block[0].set.blockIndex}>
          <h3>{exerciseName(block[0].set.exerciseCode, content)}</h3>
          {block.map(({ set, i }) => {
            const name = [text.set(set.setNumber), set.foot && t.run.foot[set.foot].toLowerCase()].filter(Boolean).join(', ')
            return (
              <div className="set-edit" key={i}>
                <span>{name}</span>
                {set.measure !== 'none' && (
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min={0}
                    max={set.target ?? undefined}
                    aria-label={text.resultOf(name)}
                    disabled={set.skipped}
                    value={set.result ?? ''}
                    onChange={(e) => {
                      const n = Number(e.target.value)
                      change(i, { result: e.target.value === '' || Number.isNaN(n) ? null : Math.min(set.target ?? 9999, Math.max(0, n)) })
                    }}
                  />
                )}
                <button
                  aria-pressed={set.skipped}
                  onClick={() => change(i, set.skipped ? { skipped: false } : { skipped: true, result: null })}
                >
                  {text.skip}
                </button>
              </div>
            )
          })}
        </section>
      ))}
      <HowItWent value={how} onChange={(fields) => setHow({ ...how, ...fields })} clock={t.finish.measured(log.measuredMinutes)} />
      {failed && (
        <p className="bad" role="alert">
          {t.finish.failed}
        </p>
      )}
      <button className="primary" onClick={() => void save()}>
        {text.saveChanges}
      </button>
    </article>
  )
}
