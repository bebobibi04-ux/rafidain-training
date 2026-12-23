// The shape of everything the app saves. XP, levels and streaks are not here: they are counted from the logs.

export type Foot = 'left' | 'right' | 'both' | 'free'
export type Surface = 'wall' | 'turf' | 'both'
export type Difficulty = 1 | 2 | 3
/** count: how many in the time of the set. steps and metres: how far. For time, less is better. */
export type MeasureKind = 'clean_of' | 'hits_of' | 'max_in_row' | 'time' | 'count' | 'steps' | 'metres' | 'none'

export interface SkillInfo {
  covers: string
  /** What can and can not be trained alone, so that a high level is not taken for more than it is. */
  alone: string
}

export interface Skill extends Partial<SkillInfo> {
  code: string
  name: string
  /** main: trained with exercises. support: counted from sets. learn: trained with videos. */
  group: 'main' | 'support' | 'learn'
}

export interface Dosage {
  sets: number | null
  reps: number | null
  seconds: number | null
  restSeconds: number | null
  /** Total reps per foot. */
  perFoot: { left: number | null; right: number | null } | null
}

export interface VideoPart {
  platform: 'youtube' | 'tiktok'
  url: string
  startSec: number | null
  endSec: number | null
  startText: string | null
}

export interface Exercise {
  code: string
  name: string
  situation: string
  skills: { primary: string | null; secondary: string[] }
  type: string
  foot: 'both_separate' | 'left_only' | 'any' | 'none'
  surface: Surface
  equipment: { balls: number; cones: number; wall: boolean; signalApp: boolean }
  steps: string[]
  coachingPoints: string[]
  commonMistakes: string[]
  easier: string | null
  harder: string | null
  difficulty: Difficulty
  /** Only for when the exercise is done on its own. In a session the block decides. */
  dosage: Dosage
  measure: { kind: MeasureKind; target: unknown }
  limits: { headersPerRep: number; longBallsPerRep: number }
  rating: 'A' | 'B' | 'C'
  ratingReason: string
  basedOn: string
  videos: VideoPart[]
  verifiedAt: string | null
  tags: string[]
  source: string
}

export interface Block {
  group: string | null
  label: string
  minutes: number
  /** Null for the warm-up, which is always the first block. */
  exerciseCode: string | null
  note: string | null
  why: string | null
  dosage: Dosage | null
  /** The foot of each set. */
  setPlan: Foot[] | null
  distance: string | null
  score: string | null
  /** How the score is counted, because it can differ from how the exercise is counted on its own. */
  scoreKind: MeasureKind | null
  moreBalls: string | null
}

export interface Session {
  code: string
  name: string
  nameSv: string
  theme: string
  type: 'pitch' | 'tunnel' | 'mini' | 'benchmark'
  difficulty: Difficulty
  focus: string
  situation: string
  surface: 'wall' | 'turf'
  foot: string
  minutes: number
  equipment: { balls: number; cones: number; wall: boolean }
  setup: string
  blocks: Block[]
  shortVersion: {
    minutes: number
    warmUpMinutes: number
    blocks: { exerciseCode: string; sets: number; blockIndex: number }[]
  } | null
  videos: VideoPart[]
  verifiedAt: string | null
  status: string
  source: string
  reviewNotes: string
}

export interface Plan {
  code: string
  name: string
  nameSv: string
  difficulty: Difficulty
  lengthWeeks: number
  goal: string
  measurableGoal: string
  /** blocks is what the app runs. It is missing when the test is a whole session. */
  test: { when: string[]; exerciseCodes: string[]; protocol: string; metric: string; blocks?: Block[] }
  progressionRule: string
  weeks: {
    week: number
    focus: string
    change: string
    must: string[]
    bonus: string[]
    mustMinutes: number
    headersMust: number
    headersAll: number
  }[]
  missing: string | null
  status: string
  source: string
  reviewNotes: string
}

/** What the user has changed on something in the library. Kept apart, so a new library never overwrites it. */
export interface OwnChange {
  /** Fields that replace the ones in the library. */
  fields?: Record<string, unknown>
  hidden?: { at: string; why: string | null }
  /** The user's own distances in the benchmark, by position in the session. */
  distances?: Record<string, string>
}

export interface SetResult {
  /** Position in the session. The same exercise can fill two blocks, so results belong to the block. */
  blockIndex: number
  exerciseCode: string
  setNumber: number
  foot: Foot | null
  measure: MeasureKind
  /** What the set was meant to be. */
  reps: number | null
  seconds: number | null
  /** How long it took. Null when it was skipped. */
  tookSeconds: number | null
  result: number | null
  /** For results that are out of something. */
  target: number | null
  skipped: boolean
}

export interface TodayAnswers {
  body: 'fresh' | 'okay' | 'tired' | 'pain'
  matchTomorrow: boolean
  heavyYesterday: boolean
  /** The artificial grass can be used today. */
  pitchOpen: boolean
  /** 15 is 15 to 20 minutes, 40 is 40 or more. */
  minutes: 15 | 25 | 40
}

export interface SessionLog {
  /** Null for a free session. */
  sessionCode: string | null
  type: Session['type'] | 'free'
  surface: 'wall' | 'turf'
  shortVersion: boolean
  startedAt: string
  finishedAt: string
  plannedMinutes: number | null
  measuredMinutes: number
  confirmedMinutes: number
  sets: SetResult[]
  headers: number
  longBalls: number
  rpe: number | null
  feeling: number | null
  note: string | null
  pains: string | null
  /** The answers on the Today tab that day. */
  today: TodayAnswers | null
  verdict: { choice: 'keep' | 'change' | 'hide'; why: string | null } | null
  savedOffline: boolean
  /** Set when this was the test of a plan. */
  planTest?: { plan: string; when: 'before' | 'after' } | null
  /** The distances in the benchmark that day, by position in the session. */
  setup?: Record<string, string> | null
}

/** Match, training and gym. They never give XP, but they decide what the app suggests. */
export interface ActivityLog {
  type: 'match' | 'team_training' | 'gym' | 'other'
  /** The day, like 2026-12-23. Can be in the future. */
  date: string
  /** Null until it has been played. */
  minutes: number | null
  heavy: boolean
  position: string | null
  /** 1 to 5. */
  ratings: Partial<
    Record<'aerial' | 'ground_duels' | 'positioning' | 'build_up' | 'scanning' | 'communication', number>
  >
  headersWon: number | null
  headersLost: number | null
  mistakes: string | null
  bestToday: string | null
  toImprove: string | null
  coachSaid: string | null
  rpe: number | null
  pains: string | null
  note: string | null
}

export type Period = 'christmas' | 'preseason' | 'season'

export interface Settings {
  /** Which period applies from which Monday, oldest first. It decides the goal of the week. */
  periods?: { from: string; period: Period }[]
  /** The Mondays of weeks that do not break the streak. */
  frozenWeeks?: string[]
  /** One at a time. How far it has come is counted from the logs. */
  activePlan?: { code: string; startedAt: string } | null
  lastExportAt?: string
}

/** Every kind of row, and what its data looks like. */
export interface Kinds {
  skill: Skill
  exercise: Exercise
  session: Session
  plan: Plan
  own_change: OwnChange
  session_log: SessionLog
  activity_log: ActivityLog
  settings: Settings
}
export type Kind = keyof Kinds
