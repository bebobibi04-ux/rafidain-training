import { t } from '../i18n'
import { addDays, dayOf, mondayOf } from '../lib/dates'
import { describeDate } from '../lib/describe'
import type { Period } from '../lib/model'
import { changeSettings, settingsOf } from '../lib/settings'
import type { SyncState } from '../lib/useSync'
import { canFreeze, GOALS, PERIODS, periodOf, setFrozen, setPeriod } from '../lib/week'
import { Chips } from './Chips'

export function WeekSettings({ sync }: { sync: SyncState }) {
  const text = t.weekSettings
  const settings = settingsOf(sync.rows)
  const today = dayOf(Date.now())
  const monday = mondayOf(today)
  const save = (edit: Parameters<typeof changeSettings>[0]) => void changeSettings(edit).then(sync.syncNow)

  return (
    <section className="panel">
      <h2>{text.title}</h2>
      <Chips
        title={text.period}
        single
        options={PERIODS}
        label={(p) => text.option(text.periods[p as Period], GOALS[p as Period])}
        chosen={[periodOf(monday, settings)]}
        onChange={([p]) => save((old) => setPeriod(old, p as Period, today))}
      />
      <h3>{text.freeze}</h3>
      <p className="muted">{text.freezeHint}</p>
      {[monday, addDays(monday, -7)].map((week, i) => {
        const frozen = settings.frozenWeeks?.includes(week) ?? false
        return (
          <button
            key={week}
            className="quiet"
            aria-pressed={frozen}
            disabled={!frozen && !canFreeze(week, today, settings)}
            onClick={() => save((old) => setFrozen(old, week, !frozen))}
          >
            {frozen ? text.unfreeze[i] : text.freezeWeek[i]} ({describeDate(week)})
          </button>
        )
      })}
    </section>
  )
}
