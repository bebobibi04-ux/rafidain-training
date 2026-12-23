// XP and levels. Counted from the logs every time and never saved, so the numbers here can change without losing anything.
import type { Content } from './content'
import { dayOf, type Day } from './dates'
import type { SetResult, Settings } from './model'
import { compareAll, lowerIsBetter, type Compared, type Log } from './results'
import { isOutOf } from './run'
import { weeksOf } from './week'

export const XP = {
  minute: 2,
  /** Time counts up to this many times what was planned, or up to a fixed number of minutes when nothing was planned. */
  mostOfPlanned: 1.5,
  mostMinutesFree: 90,
  set: 2,
  setWithResult: 5,
  /** The most a set can give extra for how good it was. */
  quality: 5,
  record: 25,
  weekGoal: 50,
  /** The most that sets can give for each minute, so that a session that is only tapped through gives almost nothing. */
  setsPerMinute: 10,
  primaryShare: 0.7
}

const LEFT = 'left_foot'

/** What it costs to leave level 1, and how much more every level after that costs. */
const COST = { skill: { first: 150, more: 50 }, total: { first: 600, more: 200 } }

export interface Level {
  level: number
  /** XP earned since this level began, and what the whole level costs. */
  into: number
  cost: number
}

export function levelOf(xp: number, of: keyof typeof COST): Level {
  let level = 1
  let into = xp
  let cost = COST[of].first
  while (into >= cost) {
    into -= cost
    cost += COST[of].more
    level++
  }
  return { level, into, cost }
}

export interface LogXp {
  time: number
  sets: number
  quality: number
  records: number
  /** For the session that reached the goal of the week. Only in the total. */
  weekGoal: number
  total: number
  skills: Map<string, number>
  minutes: Map<string, number>
  /** The levels that were reached with this log. The code is null for the total. */
  levelUps: { code: string | null; level: number }[]
}

export interface Xp {
  total: number
  skills: Map<string, number>
  byLog: Map<string, LogXp>
}

export function countXp(logs: Log[], content: Content, settings: Settings, today: Day): Xp {
  const compared = compareAll(logs)
  const goalLogs = new Set(weeksOf(today, logs, settings).flatMap((w) => (w.reached ? [w.done[w.goal - 1].id] : [])))
  const result: Xp = { total: 0, skills: new Map(), byLog: new Map() }

  for (const log of logs.filter((l) => !l.removed).sort((a, b) => a.startedAt.localeCompare(b.startedAt))) {
    const xp = xpOf(log, compared.get(log.id)!, content)
    if (goalLogs.has(log.id)) {
      xp.weekGoal = XP.weekGoal
      xp.total += XP.weekGoal
    }
    const climb = (code: string | null, before: number, gained: number) => {
      const of = code ? 'skill' : 'total'
      const { level } = levelOf(before + gained, of)
      if (level > levelOf(before, of).level) xp.levelUps.push({ code, level })
    }
    climb(null, result.total, xp.total)
    result.total += xp.total
    for (const [code, gained] of xp.skills) {
      const before = result.skills.get(code) ?? 0
      climb(code, before, gained)
      result.skills.set(code, before + gained)
    }
    result.byLog.set(log.id, xp)
  }
  return result
}

function xpOf(log: Log, scores: Compared[], content: Content): LogXp {
  const done = log.sets.filter((s) => !s.skipped)
  const minutes = done.length ? Math.min(log.confirmedMinutes, log.plannedMinutes === null ? XP.mostMinutesFree : log.plannedMinutes * XP.mostOfPlanned) : 0
  const time = Math.round(minutes * XP.minute)

  const each = done.map((set) => ({
    set,
    base: set.result === null ? XP.set : XP.setWithResult,
    quality: set.result === null ? 0 : XP.quality * qualityOf(set, scores)
  }))
  const earned = sum(each.map((e) => e.base + e.quality))
  const scale = earned ? Math.min(1, (minutes * XP.setsPerMinute) / earned) : 0

  const skills = new Map<string, number>()
  const shares = new Map<string, number>()
  const add = (to: Map<string, number>, code: string, n: number) => to.set(code, (to.get(code) ?? 0) + n)
  for (const { set, base, quality } of each) {
    const xp = (base + quality) * scale
    const share = earned ? (base + quality) / earned : 0
    for (const [code, part] of skillsOf(set.exerciseCode, content)) {
      add(skills, code, (xp + time * share) * part)
      add(shares, code, share * part)
    }
    if (set.foot === 'left') {
      add(skills, LEFT, xp)
      add(shares, LEFT, share)
    }
  }

  // One for each exercise and foot, also when it was counted in two ways.
  const records = new Map(scores.filter((s) => s.record).map((s) => [`${s.exerciseCode}/${s.foot}`, s.exerciseCode]))
  for (const exerciseCode of records.values()) {
    for (const [code, part] of skillsOf(exerciseCode, content)) add(skills, code, XP.record * part)
  }

  const parts = {
    time,
    sets: Math.round(sum(each.map((e) => e.base)) * scale),
    quality: Math.round(sum(each.map((e) => e.quality)) * scale),
    records: records.size * XP.record
  }
  return {
    ...parts,
    weekGoal: 0,
    total: parts.time + parts.sets + parts.quality + parts.records,
    skills,
    minutes: new Map([...shares].map(([code, share]) => [code, share * minutes])),
    levelUps: []
  }
}

/** From 0 to 1. Of the target when there is one, otherwise compared with the best so far, today included. */
function qualityOf(set: SetResult, scores: Compared[]): number {
  const result = set.result!
  if (isOutOf(set.measure) && set.target) return clamp(result / set.target)
  const score = scores.find((s) => s.blockIndex === set.blockIndex && s.foot === set.foot)
  if (!score) return 0
  const best = score.best === null || score.record ? score.value : score.best
  if (lowerIsBetter(set.measure)) return result > 0 ? clamp(best / result) : 1
  return best > 0 ? clamp(result / best) : 0
}

/** How the XP of an exercise is shared. Finishing has no main skill, and only counts in the total. */
function skillsOf(exerciseCode: string, content: Content): [string, number][] {
  const { primary, secondary } = content.exercise.get(exerciseCode)?.skills ?? { primary: null, secondary: [] }
  if (!primary) return []
  if (!secondary.length) return [[primary, 1]]
  return [[primary, XP.primaryShare], ...secondary.map((code): [string, number] => [code, (1 - XP.primaryShare) / secondary.length])]
}

/** Minutes for each skill since a day. */
export function minutesSince(from: Day, logs: Log[], xp: Xp): Map<string, number> {
  const all = new Map<string, number>()
  for (const log of logs) {
    if (dayOf(log.startedAt) < from) continue
    for (const [code, n] of xp.byLog.get(log.id)?.minutes ?? []) all.set(code, (all.get(code) ?? 0) + n)
  }
  return all
}

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)
