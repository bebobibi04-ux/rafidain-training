import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { t } from '../i18n'
import { addDays } from '../lib/dates'
import { describeDay } from '../lib/describe'
import type { Foot } from '../lib/model'
import type { TrendWeek } from '../lib/trends'

const WIDTH = 360
const HEIGHT = 190
const BOX = { left: 46, right: 26, top: 12, bottom: 28 }
/** About half a year. Older weeks are still in the history. */
const MOST_WEEKS = 26

interface Props {
  weeks: TrendWeek[]
  /** What the lines are. Left and right always have the same colours. */
  feet: (Foot | null)[]
  /** The top of the scale. Worked out from the values when it is not given. */
  max?: number
  format(value: number): string
}

/** Lines from week to week. The week that is touched is shown in numbers above, otherwise the latest. */
export function TrendChart({ weeks: all, feet, max, format }: Props) {
  const latest = all.at(-1)!
  const weeks = all.filter((w) => w.at > latest.at - MOST_WEEKS)
  const [picked, setPicked] = useState<number | null>(null)
  const chosen = picked === null ? null : weeks[picked]
  const shown = chosen ?? latest
  const text = t.trend

  const first = weeks[0].at
  const span = Math.max(1, latest.at - first)
  const top = max ?? niceTop(Math.max(...weeks.flatMap((w) => w.values.map((v) => v ?? 0))))
  const x = (w: TrendWeek) => BOX.left + ((w.at - first) / span) * (WIDTH - BOX.left - BOX.right)
  const y = (value: number) => HEIGHT - BOX.bottom - (value / top) * (HEIGHT - BOX.top - BOX.bottom)

  function touch(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const at = ((e.clientX - box.left) / box.width) * WIDTH
    setPicked(weeks.reduce((best, w, i) => (Math.abs(x(w) - at) < Math.abs(x(weeks[best]) - at) ? i : best), 0))
  }
  function key(e: KeyboardEvent) {
    const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (!by) return
    e.preventDefault()
    setPicked(Math.min(weeks.length - 1, Math.max(0, (picked ?? weeks.length - 1) + by)))
  }

  const lines = feet.map((foot, i) => ({ foot, i, points: weeks.filter((w) => w.values[i] !== null) }))
  const ends = lines.filter((l) => l.points.length).map((l) => y(l.points.at(-1)!.values[l.i]!))
  // The letters at the ends are left out when they would lie on top of each other. The names above are always there.
  const roomForLetters = ends.length === 2 && Math.abs(ends[0] - ends[1]) > 16

  return (
    <figure className="trend">
      <figcaption>
        <span className="muted">{text.week(describeDay(shown.monday))}</span>
        {feet.map((foot, i) => (
          <span key={String(foot)}>
            <i className={`key foot-${foot}`} />
            {foot && feet.length > 1 && `${t.run.foot[foot]} `}
            <strong>{shown.values[i] === null ? text.nothing : format(shown.values[i])}</strong>
          </span>
        ))}
      </figcaption>
      {weeks.length > 1 && (
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={text.chart}
          tabIndex={0}
          onPointerDown={touch}
          onPointerMove={touch}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}
          onKeyDown={key}
          onBlur={() => setPicked(null)}
        >
          {[0, top / 2, top].map((tick) => (
            <g key={tick}>
              <line className="grid" x1={BOX.left} x2={WIDTH - BOX.right} y1={y(tick)} y2={y(tick)} />
              <text x={BOX.left - 6} y={y(tick) + 4} textAnchor="end">
                {format(tick)}
              </text>
            </g>
          ))}
          <text x={BOX.left} y={HEIGHT - 6}>
            {describeDay(weeks[0].monday)}
          </text>
          <text x={WIDTH - BOX.right} y={HEIGHT - 6} textAnchor="end">
            {describeDay(latest.monday)}
          </text>
          {chosen && <line className="cross" x1={x(chosen)} x2={x(chosen)} y1={BOX.top} y2={HEIGHT - BOX.bottom} />}
          {lines.map(({ foot, i, points }) => (
            <g key={String(foot)} className={`foot-${foot}`}>
              <polyline points={points.map((w) => `${x(w)},${y(w.values[i]!)}`).join(' ')} />
              {points.map((w) => (
                <circle key={w.monday} cx={x(w)} cy={y(w.values[i]!)} r={w === chosen ? 6 : 4} />
              ))}
              {roomForLetters && foot && (
                <text className="end" x={x(points.at(-1)!) + 9} y={y(points.at(-1)!.values[i]!) + 5}>
                  {t.run.foot[foot][0]}
                </text>
              )}
            </g>
          ))}
        </svg>
      )}
      {weeks.length === 1 ? (
        <p className="muted">{text.oneWeek}</p>
      ) : (
        <details>
          <summary>{text.table}</summary>
          <table>
            <thead>
              <tr>
                <th>{text.weekOf}</th>
                {feet.map((foot) => (
                  <th key={String(foot)}>{foot ? t.run.foot[foot] : text.value}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.toReversed().map((w) => (
                <tr key={w.monday}>
                  <td>
                    {describeDay(w.monday)} – {describeDay(addDays(w.monday, 6))}
                  </td>
                  {w.values.map((v, i) => (
                    <td key={i}>{v === null ? '–' : format(v)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </figure>
  )
}

/** A round number at or above the highest value, where half of it is easy to read too. */
function niceTop(highest: number): number {
  if (highest <= 0) return 1
  const size = 10 ** Math.floor(Math.log10(highest))
  return [1, 2, 4, 6, 8, 10].map((n) => n * size).find((n) => n >= highest) ?? 10 * size
}
