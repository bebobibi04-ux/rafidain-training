import { useRef, useState } from 'react'
import { BackButton } from '../components/BackButton'
import { Chips } from '../components/Chips'
import { t } from '../i18n'
import type { Day } from '../lib/dates'
import { saveRow } from '../lib/db'
import type { ActivityLog } from '../lib/model'
import type { Activity } from '../lib/results'

const TYPES: ActivityLog['type'][] = ['match', 'team_training', 'gym', 'other']
const RATINGS = ['aerial', 'ground_duels', 'positioning', 'build_up', 'scanning', 'communication'] as const
const SCALE = ['1', '2', '3', '4', '5']

export const activityName = (a: ActivityLog) => t.activity.type[a.type]

const EMPTY: Omit<ActivityLog, 'type' | 'date' | 'heavy'> = {
  minutes: null,
  position: null,
  ratings: {},
  headersWon: null,
  headersLost: null,
  mistakes: null,
  bestToday: null,
  toImprove: null,
  coachSaid: null,
  rpe: null,
  pains: null,
  note: null
}

/** Logs a match, training or gym, or changes one. A match can be added before it is played. */
export function ActivityPage({ activity, today, onSaved }: { activity?: Activity; today: Day; onSaved(): void }) {
  const text = t.activity
  // Made once, so that saving twice writes the same log.
  const [id] = useState(() => activity?.id ?? crypto.randomUUID())
  const [type, setType] = useState<ActivityLog['type'] | null>(activity?.type ?? null)
  const [date, setDate] = useState(activity?.date ?? today)
  // A match is always heavy. The rest is asked, because the advice for the next day depends on it.
  const [heavy, setHeavy] = useState<boolean | null>(activity?.heavy ?? null)
  const [form, setForm] = useState<typeof EMPTY>(() => (activity ? pickForm(activity) : EMPTY))
  const [failed, setFailed] = useState(false)
  const saving = useRef(false)
  const fill = (fields: Partial<typeof EMPTY>) => setForm({ ...form, ...fields })

  const later = date > today
  const withTeam = type === 'match' || type === 'team_training'
  const missing = !type || !date ? text.needType : type !== 'match' && heavy === null ? text.needHeavy : !later && form.minutes === null ? text.needMinutes : null

  async function save(removed = false) {
    // A second tap would go back two pages.
    if (!type || saving.current) return
    saving.current = true
    setFailed(false)
    // What belongs to a match does not stay when it is changed to gym.
    const fields = withTeam ? form : { ...EMPTY, minutes: form.minutes, rpe: form.rpe, pains: form.pains, note: form.note }
    try {
      await saveRow(id, 'activity_log', { ...trim(fields), type, date, heavy: type === 'match' || heavy === true }, removed)
      onSaved()
    } catch {
      saving.current = false
      setFailed(true)
    }
  }

  const number = (key: 'minutes' | 'headersWon' | 'headersLost', label: string, max: number) => (
    <label>
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={max}
        value={form[key] ?? ''}
        onChange={(e) => fill({ [key]: e.target.value === '' ? null : Math.min(max, Math.max(0, Math.round(Number(e.target.value)))) })}
      />
    </label>
  )
  const line = (key: 'position' | 'mistakes' | 'bestToday' | 'toImprove' | 'coachSaid' | 'pains', label: string) => (
    <label>
      {label}
      <input value={form[key] ?? ''} onChange={(e) => fill({ [key]: e.target.value })} />
    </label>
  )

  return (
    <article className="finish">
      <BackButton />
      <h1>{activity ? activityName(activity) : text.add}</h1>
      {activity?.removed && (
        <section className="panel">
          <p>{text.removed}</p>
          <button onClick={() => void save(false)}>{t.log.putBack}</button>
        </section>
      )}
      <Chips
        title={text.what}
        single
        options={TYPES}
        label={(v) => text.type[v as 'match']}
        chosen={type ? [type] : []}
        onChange={([v]) => setType(v as ActivityLog['type'])}
      />
      <label>
        {text.date}
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      {type && type !== 'match' && (
        <Chips
          title={later ? text.willBeHeavy : text.wasHeavy}
          single
          options={['true', 'false']}
          label={(v) => (v === 'true' ? t.today.yes : t.today.no)}
          chosen={heavy === null ? [] : [String(heavy)]}
          onChange={([v]) => setHeavy(v === 'true')}
        />
      )}

      {later ? (
        <p className="muted">{text.later}</p>
      ) : (
        type && (
          <>
            {number('minutes', type === 'match' ? text.minutesPlayed : text.minutes, 300)}
            <p className="muted">{text.optional}</p>
            {withTeam && (
              <>
                {line('position', text.position)}
                <h2>{text.ratings}</h2>
                <p className="muted">{text.ratingsHint}</p>
                {RATINGS.map((key) => (
                  <Chips
                    key={key}
                    title={text.rating[key]}
                    options={SCALE}
                    label={(v) => v}
                    chosen={form.ratings[key] ? [String(form.ratings[key])] : []}
                    // Tapping the same number again takes it away.
                    onChange={(chosen) => {
                      const { [key]: _, ...rest } = form.ratings
                      const value = chosen.at(-1)
                      fill({ ratings: value ? { ...rest, [key]: Number(value) } : rest })
                    }}
                  />
                ))}
                <div className="pair">
                  {number('headersWon', text.headersWon, 99)}
                  {number('headersLost', text.headersLost, 99)}
                </div>
                {line('mistakes', text.mistakes)}
                {line('bestToday', text.best)}
                {line('toImprove', text.improve)}
                {line('coachSaid', text.coach)}
              </>
            )}
            <h2>{t.finish.rpe}</h2>
            <p className="muted">{t.finish.rpeEnds}</p>
            <div className="choices ten">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button key={n} aria-pressed={form.rpe === n} onClick={() => fill({ rpe: form.rpe === n ? null : n })}>
                  {n}
                </button>
              ))}
            </div>
            {line('pains', t.finish.pains)}
          </>
        )
      )}
      {type && (
        <label>
          {t.finish.note}
          <textarea rows={3} value={form.note ?? ''} onChange={(e) => fill({ note: e.target.value })} />
        </label>
      )}

      {failed && (
        <p className="bad" role="alert">
          {t.finish.failed}
        </p>
      )}
      {missing && <p className="muted">{missing}</p>}
      <button className="primary" disabled={missing !== null} onClick={() => void save(activity?.removed ?? false)}>
        {text.save}
      </button>
      {activity && !activity.removed && (
        <>
          <button className="quiet" onClick={() => void save(true)}>
            {t.log.remove}
          </button>
          <p className="muted">{t.log.removeHint}</p>
        </>
      )}
    </article>
  )
}

function pickForm(activity: Activity): typeof EMPTY {
  const { id: _, removed: __, type: ___, date: ____, heavy: _____, ...form } = activity
  return { ...EMPTY, ...form }
}

/** Empty texts are saved as nothing. */
function trim(form: typeof EMPTY): typeof EMPTY {
  return Object.fromEntries(
    Object.entries(form).map(([key, value]) => [key, typeof value === 'string' ? value.trim() || null : value])
  ) as typeof EMPTY
}
