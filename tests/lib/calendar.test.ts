import { addMonth, listMonthDays, mondayIndex } from '@src/lib/calendar'
import { expect, it } from 'vitest'

it.each([
  ['2026-12-30', '2027-01-30'],
  ['2027-01-31', '2027-02-28'],
  ['2028-01-31', '2028-02-29'],
])('a month after %s is %s', (day, expected) => {
  expect(addMonth(new Date(day))).toEqual(new Date(expected))
})

it('lists every day of a month, weeks starting on Monday', () => {
  const days = listMonthDays(new Date('2027-02-01'))

  expect(days).toHaveLength(28)
  expect(days.slice(0, 7).map(mondayIndex)).toEqual([0, 1, 2, 3, 4, 5, 6])
})
