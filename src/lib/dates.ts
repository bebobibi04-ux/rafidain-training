// Days as text, like 2026-12-23, in the time zone of the device.
export type Day = string

const two = (n: number) => String(n).padStart(2, '0')

export function dayOf(at: string | number | Date): Day {
  const d = new Date(at)
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/** Midnight where the device is. Counting with the calendar keeps it right when the clocks change. */
export function startOf(day: Day): Date {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date)
}

export function addDays(day: Day, days: number): Day {
  const d = startOf(day)
  d.setDate(d.getDate() + days)
  return dayOf(d)
}

export const mondayOf = (day: Day): Day => addDays(day, -((startOf(day).getDay() + 6) % 7))

export const daysBetween = (from: Day, to: Day) => Math.round((startOf(to).getTime() - startOf(from).getTime()) / 86_400_000)
