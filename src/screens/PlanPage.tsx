import { Fragment } from 'react'
import { BackButton } from '../components/BackButton'
import { PlanTestPanel } from '../components/PlanTestPanel'
import { SessionRow } from '../components/Rows'
import { t } from '../i18n'
import type { Progress } from '../lib/activePlan'
import type { Content, Item } from '../lib/content'
import { placeOfPlan } from '../lib/filters'
import type { Plan } from '../lib/model'
import type { PlanTest, When } from '../lib/planTest'
import { similar } from '../lib/suggest'
import { Fact } from './ExercisePage'
import { Draft } from './SessionPage'

interface Props {
  plan: Item<Plan>
  content: Content
  /** The plan that is active, which can be another one. */
  progress: Progress | null
  test: PlanTest | null
  onTest(when: When, place: 'wall' | 'turf'): void
  onActive(active: boolean): void
}

export function PlanPage({ plan: p, content, progress, test, onTest, onActive }: Props) {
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
      {mine && test && <PlanTestPanel plan={p} test={test} content={content} onStart={onTest} />}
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

/** Which sessions of a week are done, in the order of the plan. */
function doneIn(progress: Progress | null, week: number, must: boolean): boolean[] {
  const done: boolean[] = []
  for (const slot of progress?.weeks[week] ?? []) if (slot.must === must) done[slot.at] = slot.doneBy !== null
  return done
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
              <li className="muted gap">
                {(others.length ? t.plan.hidden : t.plan.noSimilar)(session.name)}
                {done[i] && <span className="badge">{t.plan.done}</span>}
              </li>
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
