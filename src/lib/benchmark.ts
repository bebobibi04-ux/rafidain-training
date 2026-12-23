import type { Session } from './model'
import { isBetter, scoresOf, type Log, type Score } from './results'

export interface BenchmarkLine {
  label: string
  score: string | null
  latest: Score
  latestAt: string
  before: Score | null
  first: Score | null
  better: boolean | null
  /** The set-up was changed after the time before, so the two can not be compared. */
  moved: boolean
}

/** Every test in the benchmark, compared with the time before and the first time. A test that was skipped keeps its older result. */
export function benchmarkLines(session: Session, logs: Log[]): BenchmarkLine[] {
  const done = logs
    .filter((l) => !l.removed && l.sessionCode === session.code)
    .flatMap((log) => scoresOf(log).map((score) => ({ score, log, setup: log.setup ? (log.setup[score.blockIndex] ?? '') : null, place: log.surface })))
  // The wall tests can also be done in the tunnel. Those are only compared with each other.
  const groups = Map.groupBy(done, ({ score, place }) => [score.blockIndex, score.foot, score.measure, place].join('/'))
  return [...groups.values()]
    .map((times) => {
      const [latest] = times
      // When a set was skipped it is out of fewer balls, and can not be compared.
      const alike = times.filter(({ score }) => score.target === latest.score.target && score.seconds === latest.score.seconds)
      const before = alike.at(1)
      const block = session.blocks[latest.score.blockIndex]
      // Logs from before the distances were saved do not say what they were.
      const moved = !!before && before.setup !== null && latest.setup !== null && before.setup !== latest.setup
      return {
        block: latest.score.blockIndex,
        label: block?.label ?? latest.score.exerciseCode,
        score: block?.score ?? null,
        latest: latest.score,
        latestAt: latest.log.startedAt,
        before: before?.score ?? null,
        first: alike.length > 2 ? alike.at(-1)!.score : null,
        better: before && !moved && before.score.value !== latest.score.value ? isBetter(latest.score, before.score) : null,
        moved
      }
    })
    .sort((a, b) => a.block - b.block)
    .map(({ block: _, ...line }) => line)
}
