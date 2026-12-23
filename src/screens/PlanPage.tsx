import { Fragment } from 'react'
import { BackButton } from '../components/BackButton'
import { SessionRow } from '../components/Rows'
import { t } from '../i18n'
import type { Progress } from '../lib/activePlan'
import type { Content, Item } from '../lib/content'
import { placeOfPlan } from '../lib/filters'
import type { Plan } from '../lib/model'
import { similar } from '../lib/suggest'
import { Fact } from './ExercisePage'
import { Draft } from './SessionPage'

interface Props {
  plan: Item<Plan>
  content: Content
  /** The plan that is active, which can be another one. */
  progress: Progress | null
  onActive(active: boolean): void
}

export function PlanPage({ plan: p, content, progress, onActive }: Props) {
  const text = t.plan
  const mine = progress?.plan.code === p.code ? progress : null
  return (
    <article>
      <BackButton />
      <p className="code">{p.code}</p>
      <h1>{p.name}</h1>
      <p>{p.goal}</p>
      <p className="muted">{[t.weeks(p.lengthWeeks), t.place[placeOfPlan(p, content)], t.level[p.difficulty]].join('  ·  ')}</p>
      {mine && (
        <section className="panel">
          <p>
            {text.active} {mine.finished ? text.finished : `${text.position(mine.week + 1, p.weeks.length)}.`}
          </p>
          <button className="quiet" onClick={() => onActive(false)}>
            {text.stop}
          </button>
          <p className="muted">{text.stopHint}</p>
        </section>
      )}
      <dl className="facts">
        <Fact name={text.measurable}>{p.measurableGoal}</Fact>
        <Fact name={text.test}>
          {p.test.metric}, {p.test.when.join(', ')}. {p.test.protocol}
        </Fact>
        <Fact name={text.rule}>{p.progressionRule}</Fact>
        {p.missing && <Fact name={text.missing}>{p.missing}</Fact>}
      </dl>
      {p.weeks.map((w, i) => (
        <section key={w.week}>
          <h2 className="theme">
            {text.week(w.week)}: {w.focus}
            {mine && !mine.finished && mine.week === i && <span className="badge">{text.now}</span>}
          </h2>
          <p className="muted">{w.change}</p>
          <Sessions title={text.must} codes={w.must} content={content} done={doneIn(mine, i, true)} />
          <Sessions title={text.bonus} codes={w.bonus} content={content} done={doneIn(mine, i, false)} />
        </section>
      ))}
      <Draft notes={p.reviewNotes} />
      {!mine && (
        <div className="start">
          <button className="primary" onClick={() => onActive(true)}>
            {progress && !progress.finished ? text.startInstead(progress.plan.name) : text.start}
          </button>
        </div>
      )}
    </article>
  )
}

/** Which sessions of a week are done, in the order of the plan. Only the week the user is in is followed one by one. */
function doneIn(progress: Progress | null, week: number, must: boolean): boolean[] {
  if (progress?.week !== week) return []
  return progress.slots.filter((s) => s.must === must).map((s) => s.doneBy !== null)
}

function Sessions({ title, codes, content, done }: { title: string; codes: string[]; content: Content; done: boolean[] }) {
  return (
    <>
      <h3>{title}</h3>
      <ul className="rows">
        {codes.map((code, i) => {
          const session = content.session.get(code)
          if (!session) return null
          if (!session.hidden) return <SessionRow key={`${code}${i}`} session={session} extra={done[i] ? t.plan.done : null} />
          const others = similar(session, content)
          return (
            <Fragment key={`${code}${i}`}>
              <li className="muted gap">{(others.length ? t.plan.hidden : t.plan.noSimilar)(session.name)}</li>
              {others.map((s) => (
                <SessionRow key={s.code} session={s} />
              ))}
            </Fragment>
          )
        })}
      </ul>
    </>
  )
}
