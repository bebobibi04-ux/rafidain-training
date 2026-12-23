import { useEffect, useRef } from 'react'
import { t } from '../i18n'

const HOLD_MS = 450
const REPEAT_MS = 90

interface Props {
  value: number
  onChange(value: number): void
  /** The small step. A second pair of buttons takes ten times as much when `far` is set. */
  by?: number
  far?: boolean
  min?: number
  max?: number
  unit?: string
}

/** A big number with a minus and a plus. Holding a button goes on counting. */
export function Stepper({ value, onChange, by = 1, far = false, min = 0, max = 9999, unit }: Props) {
  const now = useRef(value)
  now.current = value
  const add = (n: number) => {
    const next = Math.min(max, Math.max(min, Math.round((now.current + n) * 10) / 10))
    now.current = next
    onChange(next)
  }
  const steps = far ? [-by * 10, -by, by, by * 10] : [-by, by]
  const half = steps.length / 2
  const button = (n: number) => <StepButton key={n} n={n} plain={!far} add={add} />
  return (
    <div className="stepper">
      <output>
        {by < 1 ? value.toFixed(1) : value}
        {unit && <small> {unit}</small>}
      </output>
      <div>
        {steps.slice(0, half).map(button)}
        {steps.slice(half).map(button)}
      </div>
    </div>
  )
}

function StepButton({ n, plain, add }: { n: number; plain: boolean; add(n: number): void }) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const held = useRef(false)
  const latest = useRef(add)
  latest.current = add
  const stop = () => clearTimeout(timer.current)
  const repeat = () => {
    held.current = true
    latest.current(n)
    timer.current = setTimeout(repeat, REPEAT_MS)
  }
  useEffect(() => stop, [])
  const sign = n < 0 ? '−' : '+'
  return (
    <button
      type="button"
      aria-label={`${n < 0 ? t.run.less : t.run.more} ${Math.abs(n)}`}
      onPointerDown={() => {
        held.current = false
        stop()
        timer.current = setTimeout(repeat, HOLD_MS)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      // A click also comes from the keyboard. After a long press it has already been counted.
      onClick={() => (held.current ? (held.current = false) : add(n))}
    >
      {plain ? sign : `${sign}${Math.abs(n)}`}
    </button>
  )
}
