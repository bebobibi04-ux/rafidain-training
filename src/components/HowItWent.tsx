import type { ReactNode } from 'react'
import { t } from '../i18n'
import type { Finish } from '../lib/run'
import { Stepper } from './Stepper'

export type HowItWentFields = Pick<Finish, 'minutes' | 'rpe' | 'feeling' | 'note' | 'pains'>

/** The questions after a session. Also used when a log is changed. */
export function HowItWent({ value: f, onChange, clock }: { value: HowItWentFields; onChange(fields: Partial<HowItWentFields>): void; clock: ReactNode }) {
  const text = t.finish
  return (
    <>
      <h2>{text.time}</h2>
      <p className="muted">{clock}</p>
      <Stepper value={f.minutes} onChange={(minutes) => onChange({ minutes })} min={1} max={300} unit="min" />

      <h2>{text.rpe}</h2>
      <p className="muted">{text.rpeEnds}</p>
      <div className="choices ten">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button key={n} aria-pressed={f.rpe === n} onClick={() => onChange({ rpe: f.rpe === n ? null : n })}>
            {n}
          </button>
        ))}
      </div>

      <h2>{text.feeling}</h2>
      <div className="choices five">
        {([1, 2, 3, 4, 5] as const).map((n) => (
          <button key={n} aria-pressed={f.feeling === n} onClick={() => onChange({ feeling: f.feeling === n ? null : n })}>
            {text.feelings[n]}
          </button>
        ))}
      </div>

      <label>
        {text.note}
        <textarea rows={3} value={f.note} onChange={(e) => onChange({ note: e.target.value })} />
      </label>
      <label>
        {text.pains}
        <input value={f.pains} onChange={(e) => onChange({ pains: e.target.value })} />
      </label>
    </>
  )
}
