import { useDeferredValue, useMemo, useRef, useState } from 'react'
import { BackButton } from '../components/BackButton'
import { Chips } from '../components/Chips'
import { t } from '../i18n'
import {
  blockFor,
  choicesAt,
  move,
  paceOf,
  scoreOf,
  totalsOf,
  trainsNames,
  withDose,
  withFoot,
  wrongPlace,
  type Draft,
  type Pace,
  type Place
} from '../lib/builder'
import type { Content } from '../lib/content'
import { describeDose, describeEquipment, describeFeet } from '../lib/describe'
import { buildIndex } from '../lib/libraryIndex'
import type { Block, Exercise, Foot } from '../lib/model'
import { buildSearch } from '../lib/search'

interface Props {
  draft: Draft
  content: Content
  onChange(draft: Draft): void
  onSave(draft: Draft): Promise<void>
  onStartOver(): void
}

export function Builder({ draft, content, onChange, onSave, onStartOver }: Props) {
  const text = t.builder
  const [adding, setAdding] = useState(false)
  const [open, setOpen] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)
  const saving = useRef(false)
  const pace = useMemo(() => paceOf(content), [content])
  const totals = useMemo(() => totalsOf(draft, content), [draft, content])
  const wrong = wrongPlace(draft, content)
  const { blocks } = draft
  const set = (fields: Partial<Draft>) => onChange({ ...draft, ...fields })
  const setBlock = (at: number, block: Block) => set({ blocks: blocks.map((b, i) => (i === at ? block : b)) })

  if (adding) {
    return (
      <Picker
        content={content}
        place={draft.surface}
        onClose={() => setAdding(false)}
        onPick={(exercise) => {
          set({ blocks: [...blocks, blockFor(exercise, pace)] })
          setOpen(null)
          setAdding(false)
        }}
      />
    )
  }

  const missing = blocks.length < 2 ? text.needExercise : wrong.length ? text.wrongPlace(wrong.map((e) => e.name).join(', '), t.place[draft.surface].toLowerCase()) : !draft.name.trim() ? text.needName : null

  async function save() {
    if (saving.current) return
    saving.current = true
    setFailed(false)
    try {
      await onSave(draft)
    } catch {
      saving.current = false
      setFailed(true)
    }
  }

  return (
    <article className="builder">
      <BackButton />
      <h1>{draft.code ? text.change : text.title}</h1>
      <Chips
        title={text.where}
        single
        options={['turf', 'wall']}
        label={(v) => t.place[v as Place]}
        chosen={[draft.surface]}
        onChange={([surface]) => set({ surface: surface as Place })}
      />
      <label>
        {text.name}
        <input value={draft.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} />
      </label>

      <section className="panel">
        <p className="big">{t.minutes(totals.minutes)}</p>
        <p className="muted">
          {[describeEquipment(totals.equipment), totals.headers > 0 && text.headers(totals.headers), totals.longBalls > 0 && text.longBalls(totals.longBalls)]
            .filter(Boolean)
            .join('  ·  ')}
        </p>
        <p className="muted">{text.estimate}</p>
      </section>

      <ol className="blocks">
        {blocks.map((block, i) => (
          <li key={i}>
            <h3>
              <span>
                {block.label} {block.exerciseCode && <span className="code">{block.exerciseCode}</span>}
              </span>
              <span className="muted">{t.minutes(block.minutes)}</span>
            </h3>
            {block.dosage && <p>{describeDose(block.dosage)}</p>}
            {block.setPlan && <p className="muted">{describeFeet(block.setPlan)}</p>}
            {wrong.some((e) => e.code === block.exerciseCode) && <p className="bad">{text.notHere}</p>}
            <div className="block-tools">
              <button aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                {open === i ? text.close : text.edit}
              </button>
              {i > 0 && (
                <>
                  <button
                    aria-label={text.up(block.label)}
                    disabled={i === 1}
                    onClick={() => {
                      set({ blocks: move(blocks, i, i - 1) })
                      setOpen(null)
                    }}
                  >
                    ↑
                  </button>
                  <button
                    aria-label={text.down(block.label)}
                    disabled={i === blocks.length - 1}
                    onClick={() => {
                      set({ blocks: move(blocks, i, i + 1) })
                      setOpen(null)
                    }}
                  >
                    ↓
                  </button>
                  <button
                    aria-label={text.remove(block.label)}
                    onClick={() => {
                      set({ blocks: blocks.filter((_, n) => n !== i) })
                      setOpen(null)
                    }}
                  >
                    ✕
                  </button>
                </>
              )}
            </div>
            {open === i && <BlockEditor block={block} exercise={content.exercise.get(block.exerciseCode ?? '')} pace={pace} onChange={(b) => setBlock(i, b)} />}
          </li>
        ))}
      </ol>
      <button onClick={() => setAdding(true)}>{text.add}</button>

      <label>
        {text.focus}
        <input value={draft.focus} onChange={(e) => set({ focus: e.target.value })} />
      </label>
      <label>
        {text.setup}
        <textarea rows={2} value={draft.setup} onChange={(e) => set({ setup: e.target.value })} />
      </label>
      <button className="quiet" onClick={onStartOver}>
        {draft.code ? text.undoAll : text.startOver}
      </button>
      {failed && (
        <p className="bad" role="alert">
          {t.finish.failed}
        </p>
      )}
      <div className="start column">
        {missing && <p className="muted">{missing}</p>}
        <button className="primary" disabled={missing !== null} onClick={() => void save()}>
          {text.save}
        </button>
      </div>
    </article>
  )
}

const FEET: Foot[] = ['left', 'right', 'both']

function BlockEditor({ block, exercise, pace, onChange }: { block: Block; exercise?: Exercise; pace: Pace; onChange(block: Block): void }) {
  const text = t.builder
  const note = (
    <label>
      {text.note}
      <textarea rows={2} value={block.note ?? ''} onChange={(e) => onChange({ ...block, note: e.target.value || null })} />
    </label>
  )
  const dose = block.dosage
  if (!dose) {
    return (
      <div className="panel">
        <Count label={text.minutes} value={block.minutes} min={1} max={20} onChange={(minutes) => onChange({ ...block, minutes })} />
        {note}
      </div>
    )
  }
  const change = (fields: Partial<typeof dose>) => onChange(withDose(block, { ...dose, ...fields }, pace))
  const by = dose.reps !== null ? 'reps' : dose.seconds !== null ? 'seconds' : 'open'
  const chooseFeet = exercise?.foot === 'both_separate' && block.setPlan
  return (
    <div className="panel">
      <Count label={text.sets} value={dose.sets ?? 1} min={1} max={12} onChange={(sets) => change({ sets })} />
      <Chips
        title={text.eachSet}
        single
        options={['reps', 'seconds', 'open']}
        label={(v) => text.by[v as 'reps']}
        chosen={[by]}
        onChange={([v]) => v !== by && change({ reps: v === 'reps' ? 10 : null, seconds: v === 'seconds' ? 45 : null })}
      />
      {dose.reps !== null && <Count label={text.by.reps} value={dose.reps} min={1} max={100} onChange={(reps) => change({ reps })} />}
      {dose.seconds !== null && <Count label={text.by.seconds} value={dose.seconds} by={5} min={5} max={600} onChange={(seconds) => change({ seconds })} />}
      <Count label={text.rest} value={dose.restSeconds ?? 0} by={5} min={0} max={300} onChange={(rest) => change({ restSeconds: rest || null })} />
      {chooseFeet && (
        <fieldset className="chips">
          <legend>{text.feet}</legend>
          {block.setPlan!.map((foot, i) => (
            <button key={i} onClick={() => onChange(withFoot(block, i, FEET[(FEET.indexOf(foot) + 1) % FEET.length]))}>
              {i + 1} {t.setFoot[foot]}
            </button>
          ))}
        </fieldset>
      )}
      {exercise && exercise.measure.kind !== 'none' && (
        <button
          className="quiet"
          aria-pressed={block.score !== null}
          onClick={() => onChange({ ...block, ...(block.score === null ? scoreOf(exercise) : { score: null, scoreKind: null }) })}
        >
          {block.score === null ? text.count : text.countOff}
        </button>
      )}
      {note}
    </div>
  )
}

/** A number on one line with a minus and a plus. */
function Count({ label, value, by = 1, min, max, onChange }: { label: string; value: number; by?: number; min: number; max: number; onChange(value: number): void }) {
  const to = (n: number) => onChange(Math.min(max, Math.max(min, n)))
  return (
    <div className="count">
      <span>{label}</span>
      <button aria-label={`${t.run.less}, ${label}`} disabled={value <= min} onClick={() => to(value - by)}>
        −
      </button>
      <output>{value}</output>
      <button aria-label={`${t.run.more}, ${label}`} disabled={value >= max} onClick={() => to(value + by)}>
        +
      </button>
    </div>
  )
}

function Picker({ content, place, onPick, onClose }: { content: Content; place: Place; onPick(exercise: Exercise): void; onClose(): void }) {
  const [query, setQuery] = useState('')
  const slow = useDeferredValue(query)
  const index = useMemo(() => buildIndex(content), [content])
  const found = useMemo(() => {
    const matches = buildSearch(slow)
    return choicesAt(content, place).filter((e) => matches(index.get(`exercise/${e.code}`)!))
  }, [slow, content, place, index])
  return (
    <>
      <button className="back" onClick={onClose}>
        {t.library.back}
      </button>
      <h1>{t.builder.add}</h1>
      <input
        className="search"
        type="search"
        enterKeyHint="search"
        placeholder={t.library.search}
        aria-label={t.library.search}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <p role="status">{t.builder.choices(found.length, t.place[place].toLowerCase())}</p>
      <ul className="rows">
        {found.map((e) => (
          <li key={e.code}>
            <button className="row pick" onClick={() => onPick(e)}>
              <span className="code">{e.code}</span>
              <span className="row-text">
                <strong>{e.name}</strong>
                <span>{e.situation}</span>
                <small>{[t.exercise.rating[e.rating], t.level[e.difficulty], trainsNames(e, content)].filter(Boolean).join('  ·  ')}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
