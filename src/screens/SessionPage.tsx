import { BackButton } from '../components/BackButton'
import { Clip } from '../components/Clip'
import { t } from '../i18n'
import type { Item } from '../lib/content'
import { describeDose, describeEquipment, describeFeet } from '../lib/describe'
import type { Block, Session } from '../lib/model'
import { Fact } from './ExercisePage'

export function SessionPage({ session: s }: { session: Item<Session> }) {
  const text = t.session
  return (
    <article>
      <BackButton />
      <p className="code">{s.code}</p>
      <h1>{s.name}</h1>
      <p>{s.focus}</p>
      <p>{s.situation}</p>
      <p className="muted">{[s.theme, t.minutes(s.minutes), t.place[s.surface], t.level[s.difficulty]].join('  ·  ')}</p>
      <dl className="facts">
        <Fact name={t.exercise.equipment}>{describeEquipment(s.equipment)}</Fact>
        <Fact name={text.setup}>{s.setup}</Fact>
      </dl>
      {s.videos.map((v) => (
        <Clip key={v.url} video={v} />
      ))}

      <h2>{text.blocks}</h2>
      <ol className="blocks">
        {s.blocks.map((block, i) => (
          // The same exercise can be in two blocks, so the position is what tells them apart.
          <BlockItem key={i} block={block} />
        ))}
      </ol>

      {s.shortVersion && (
        <section className="panel">
          <h2>{text.short(s.shortVersion.minutes)}</h2>
          <ul>
            <li>{text.warmUp(s.shortVersion.warmUpMinutes)}</li>
            {s.shortVersion.blocks.map((b) => (
              <li key={b.blockIndex}>
                {s.blocks[b.blockIndex].label}, {t.dose.sets(b.sets)}
              </li>
            ))}
          </ul>
        </section>
      )}
      <Draft notes={s.reviewNotes} />
    </article>
  )
}

function BlockItem({ block: b }: { block: Block }) {
  return (
    <li>
      <h3>
        {b.exerciseCode ? (
          <a href={`#library/exercise/${b.exerciseCode}`}>
            {b.label} <span className="code">{b.exerciseCode}</span>
          </a>
        ) : (
          b.label
        )}
        <span className="muted">{t.minutes(b.minutes)}</span>
      </h3>
      {b.why && <p>{b.why}</p>}
      {b.dosage && <p>{describeDose(b.dosage)}</p>}
      {b.setPlan && <p>{describeFeet(b.setPlan)}</p>}
      {b.distance && <p>{b.distance}</p>}
      {b.score && (
        <p>
          <strong>{t.session.score}:</strong> {b.score}
        </p>
      )}
      {b.note && <p>{b.note}</p>}
      {b.moreBalls && <p className="muted">{b.moreBalls}</p>}
    </li>
  )
}

export function Draft({ notes }: { notes: string }) {
  if (!notes) return null
  return (
    <details>
      <summary>{t.session.about}</summary>
      <p className="muted">{notes}</p>
    </details>
  )
}
