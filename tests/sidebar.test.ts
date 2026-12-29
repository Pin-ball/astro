import { parseSidebar } from '@src/preferences/sidebar'
import { expect, it } from 'vitest'

it.each([
  ['closed', 'closed'],
  ['half', 'open'],
  [undefined, 'open'],
])('reads the stored sidebar %j as %j', (value, sidebar) => {
  expect(parseSidebar(value)).toBe(sidebar)
})
