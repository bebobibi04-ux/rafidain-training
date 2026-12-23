import { t } from '../i18n'
import type { Content } from '../lib/content'
import { describeDate, describeScore } from '../lib/describe'
import type { Plan } from '../lib/model'
import { placesOfTest, type PlanTest, type When } from '../lib/planTest'

interface Props {
  plan: Plan
  test: PlanTest
  content: Content
  onStart(when: When, place: 'wall' | 'turf'): void
}

/** The test of the plan that is active: when to do it, and how the two compare. */
export function PlanTestPanel({ plan, test, content, onStart }: Props) {
  const text = t.planTest
  const places = placesOfTest(plan, content)
  return (
    <section className="panel">
      <h2>{text.title}</h2>
      <p>{plan.test.metric}</p>
      {test.due && (
        <>
          <p className="muted">{text.due[test.due]}</p>
          {places.map((place) => (
            <button key={place} className="primary" onClick={() => onStart(test.due!, place)}>
              {places.length > 1 ? text.startAt[place] : text.start}
            </button>
          ))}
        </>
      )}
      {test.lines.length > 0 && (
        <table className="compare">
          <thead>
            <tr>
              <th />
              <th>{text.before}</th>
              <th>{text.after}</th>
            </tr>
          </thead>
          <tbody>
            {test.lines.map((l, i) => (
              <tr key={i}>
                <td>
                  {l.name}
                  {(l.before ?? l.after)!.foot && <small className="muted">{t.run.foot[(l.before ?? l.after)!.foot!]}</small>}
                </td>
                <td>{l.before ? describeScore(l.before) : '–'}</td>
                <td>
                  {l.after ? describeScore(l.after) : '–'}
                  {l.better !== null && <small>{l.better ? t.benchmark.up : t.benchmark.down}</small>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {(test.before || test.after) && (
        <p className="muted">
          {[test.before && `${text.before} ${describeDate(test.before.startedAt)}`, test.after && `${text.after} ${describeDate(test.after.startedAt)}`]
            .filter(Boolean)
            .join('  ·  ')}
        </p>
      )}
    </section>
  )
}
