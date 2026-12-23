import { useMemo } from 'react'
import { BackButton } from '../components/BackButton'
import { Clip } from '../components/Clip'
import { SessionRow } from '../components/Rows'
import { t } from '../i18n'
import { changeOwn, visible, type Content, type Item } from '../lib/content'
import { describeDose, describeEquipment, describeMeasure, describeSkills } from '../lib/describe'
import type { Exercise } from '../lib/model'

export function ExercisePage({ exercise: e, content, onSaved }: { exercise: Item<Exercise>; content: Content; onSaved(): void }) {
  const text = t.exercise
  const usedIn = useMemo(
    () => visible(content.session).filter((s) => s.blocks.some((b) => b.exerciseCode === e.code)),
    [content, e.code]
  )
  // Said openly instead of being made up.
  const missing = [
    !e.coachingPoints.length && text.coaching,
    !e.commonMistakes.length && text.mistakes,
    !e.easier && text.easier,
    !e.harder && text.harder
  ].filter((what) => what !== false)

  const check = (verifiedAt: string | null) => void changeOwn('exercise', e.code, { verifiedAt }).then(onSaved)

  return (
    <article>
      <BackButton />
      <p className="code">{e.code}</p>
      <h1>{e.name}</h1>
      <p>{e.situation}</p>
      <p className="muted">
        {[
          text.rating[e.rating],
          t.level[e.difficulty],
          t.place[e.surface],
          t.foot[e.foot]
        ].join('  ·  ')}
      </p>
      {e.videos.length ? e.videos.map((v) => <Clip key={`${v.url}${v.startSec}`} video={v} />) : <p className="muted">{text.noVideo}</p>}

      <h2>{text.steps}</h2>
      <ol>
        {e.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <Points title={text.coaching} points={e.coachingPoints} />
      <Points title={text.mistakes} points={e.commonMistakes} />

      <dl className="facts">
        {e.easier && <Fact name={text.easier}>{e.easier}</Fact>}
        {e.harder && <Fact name={text.harder}>{e.harder}</Fact>}
        <Fact name={text.onItsOwn}>{describeDose(e.dosage)}</Fact>
        <Fact name={text.counting}>{describeMeasure(e.measure)}</Fact>
        <Fact name={text.equipment}>{describeEquipment(e.equipment)}</Fact>
        <Fact name={text.trains}>{describeSkills(e, content)}</Fact>
        <Fact name={text.why}>
          <span lang="sv">{e.ratingReason}</span>
        </Fact>
      </dl>
      {missing.length > 0 && <p className="muted">{text.missing(missing.join(', ').toLowerCase())}</p>}

      <section className="panel">
        <p>{e.verifiedAt ? text.checked(e.verifiedAt.slice(0, 10)) : text.notChecked}</p>
        <p className="muted">{text.basedOn[e.basedOn] ?? e.basedOn}</p>
        {e.verifiedAt ? (
          <button className="quiet" onClick={() => check(null)}>
            {text.uncheck}
          </button>
        ) : (
          <button onClick={() => check(new Date().toISOString())}>{text.check}</button>
        )}
      </section>

      {usedIn.length > 0 && (
        <>
          <h2>{text.usedIn}</h2>
          <ul className="rows">
            {usedIn.map((s) => (
              <SessionRow key={s.code} session={s} />
            ))}
          </ul>
        </>
      )}
    </article>
  )
}

function Points({ title, points }: { title: string; points: string[] }) {
  if (!points.length) return null
  return (
    <>
      <h2>{title}</h2>
      <ul>
        {points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </>
  )
}

export function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  )
}
