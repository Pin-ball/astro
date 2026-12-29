import type { ProjectColor } from '@src/domain/projectLook'
import { chooseProjectColor, PROJECT_COLORS } from '@src/domain/projectLook'
import { expect, it } from 'vitest'

it('takes the color farthest from those in use', () => {
  expect(chooseProjectColor(['yellow'])).toBe('blue')
  expect(chooseProjectColor(['yellow', 'blue'])).toBe('teal')
})

it('uses every color once before using one again', () => {
  const colors: ProjectColor[] = []
  for (const _ of PROJECT_COLORS) colors.push(chooseProjectColor(colors))

  expect(new Set(colors).size).toBe(PROJECT_COLORS.length)
  expect(chooseProjectColor([...colors, 'yellow'])).toBe('blue')
})
