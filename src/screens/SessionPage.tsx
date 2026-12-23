import { BackButton } from '../components/BackButton'
import { Clip } from '../components/Clip'
import { t } from '../i18n'
import { show, type Item } from '../lib/content'
import { describeDate, describeDose, describeEquipment, describeFeet } from '../lib/describe'
import type { Block, Session } from '../lib/model'
import type { Log } from '../lib/results'
import { Fact } from './ExercisePage'

interface Props {
  session: Item<Session>
  logs: Log[]
  onStart(short: boolean): void
  onSaved(): void
}

export function SessionPage({ session: s, logs, onStart, onSaved }: Props) {
  const text = t.session
  const said = logs.filter((l) => !l.removed && l.sessionCode === s.code && l.verdict?.why)
  return (
    <article>
      <BackButton />
      <p className="code">{s.code}</p>
      <h1>{s.name}</h1>
      <p>{s.focus}</p>
      <p>{s.situation}</p>
      <p className="muted">{[s.theme, t.minutes(s.minutes), t.place[s.surface], t.level[s.difficulty]].join('  ·  ')}</p>
      {s.hidden && (
        <section className="panel">
          <p>
            {text.hidden(describeDate(s.hidden.at))} {s.hidden.why}
          </p>
          <button onClick={() => void show('session', s.code).then(onSaved)}>{text.show}</button>
        </section>
      )}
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
      {said.length > 0 && (
        <>
          <h2>{text.said}</h2>
          <ul>
            {said.map((l) => (
              <li key={l.id}>
                {describeDate(l.startedAt)}: {t.finish.choices[l.verdict!.choice]}. {l.verdict!.why}
              </li>
            ))}
          </ul>
        </>
      )}
      <Draft notes={s.reviewNotes} />
      <div className="start">
        <button className="primary" onClick={() => onStart(false)}>
          {text.start}
        </button>
        {s.shortVersion && <button onClick={() => onStart(true)}>{text.startShort(s.shortVersion.minutes)}</button>}
      </div>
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
