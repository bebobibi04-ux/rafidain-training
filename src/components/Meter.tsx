import type { Level } from '../lib/xp'

/** How far it is to the next level. The numbers are always written next to it. */
export function Meter({ level }: { level: Level }) {
  return (
    <span className="meter" aria-hidden="true">
      <span style={{ width: `${(100 * level.into) / level.cost}%` }} />
    </span>
  )
}
