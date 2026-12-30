const DAY_MS = 86_400_000

export function daysUntil(date: Date, now: Date): number {
  return (date.getTime() - now.getTime()) / DAY_MS
}

export function dayOf(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
}

export function addDays(day: Date, count: number): Date {
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() + count))
}

export function firstOfMonth(day: Date, monthOffset = 0): Date {
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + monthOffset, 1))
}

export function listMonthDays(month: Date): Date[] {
  const first = firstOfMonth(month)
  const lastDate = addDays(firstOfMonth(month, 1), -1).getUTCDate()

  return Array.from({ length: lastDate }, (_, index) => addDays(first, index))
}

export function addMonth(day: Date): Date {
  const days = listMonthDays(firstOfMonth(day, 1))

  return days[Math.min(day.getUTCDate(), days.length) - 1] ?? day
}

export function mondayIndex(day: Date): number {
  return (day.getUTCDay() + 6) % 7
}
