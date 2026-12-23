import { useState, type ReactNode } from 'react'
import { t } from '../i18n'
import { addDays, mondayOf, startOf, type Day } from '../lib/dates'
import { describeDate } from '../lib/describe'

export interface DayMark {
  day: Day
  kind: 'session' | 'activity'
}

/** A month at a time. A day that is tapped shows what was done under the calendar. */
export function Calendar({ today, marks, children }: { today: Day; marks: DayMark[]; children(day: Day): ReactNode }) {
  const [month, setMonth] = useState(`${today.slice(0, 7)}-01`)
  const [picked, setPicked] = useState<Day | null>(null)
  const byDay = Map.groupBy(marks, (m) => m.day)
  const text = t.calendar

  const go = (months: number) => {
    const first = startOf(month)
    first.setMonth(first.getMonth() + months)
    setMonth(addDays(`${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-01`, 0))
    setPicked(null)
  }

  const days: Day[] = []
  // Whole weeks, and always until the month is over.
  for (let day = mondayOf(month); day.slice(0, 7) <= month.slice(0, 7) || days.length % 7; day = addDays(day, 1)) days.push(day)

  return (
    <section>
      <div className="month">
        <button onClick={() => go(-1)} aria-label={text.before}>
          ‹
        </button>
        <h3>{startOf(month).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h3>
        <button onClick={() => go(1)} aria-label={text.after}>
          ›
        </button>
      </div>
      <div className="days">
        {text.weekdays.map((name) => (
          <span key={name} className="muted" aria-hidden="true">
            {name}
          </span>
        ))}
        {days.map((day) => {
          if (day.slice(0, 7) !== month.slice(0, 7)) return <span key={day} />
          const done = byDay.get(day) ?? []
          return (
            <button
              key={day}
              className={day === today ? 'now' : ''}
              disabled={!done.length}
              aria-pressed={day === picked}
              aria-label={text.day(describeDate(day), done.length)}
              onClick={() => setPicked(day === picked ? null : day)}
            >
              {Number(day.slice(8))}
              <span className="marks">
                {done.slice(0, 3).map((m, i) => (
                  <i key={i} className={m.kind} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <p className="muted legend">
        <i className="session" /> {text.session} <i className="activity" /> {text.activity}
      </p>
      {picked && children(picked)}
    </section>
  )
}
