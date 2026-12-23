import { useCallback, useEffect, useState } from 'react'
import { dayOf, type Day } from './dates'
import { getMeta, setMeta } from './db'
import type { TodayAnswers } from './model'
import type { Choice } from './today'

const KEY = 'today'
const CHECK_MS = 30_000

interface Saved {
  day: Day
  /** Only what the user has tapped. What the logs know is added when it is shown. */
  answers: Partial<TodayAnswers>
  /** Null follows the advice. */
  picked: Choice | null
}

/** The answers of the day, kept on this device. They are empty again the next morning. */
export function useToday() {
  const [day, setDay] = useState(() => dayOf(Date.now()))
  const [saved, setSaved] = useState<Saved | null>(null)

  useEffect(() => {
    void getMeta<Saved>(KEY).then((old) => setSaved((now) => now ?? old ?? { day, answers: {}, picked: null }))
    const check = () => setDay(dayOf(Date.now()))
    const timer = setInterval(check, CHECK_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  const current = saved?.day === day ? saved : { day, answers: {}, picked: null }
  const save = useCallback((next: Saved) => {
    setSaved(next)
    void setMeta(KEY, next)
  }, [])

  return {
    day,
    ready: saved !== null,
    own: current.answers,
    picked: current.picked,
    // Other answers can give another advice, so the user's own pick does not stay.
    answer: (fields: Partial<TodayAnswers>) => save({ day, answers: { ...current.answers, ...fields }, picked: null }),
    pick: (picked: Choice | null) => save({ ...current, picked })
  }
}

export type TodayState = ReturnType<typeof useToday>
