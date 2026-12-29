import { parseListWidth } from '@src/preferences/listWidth'
import { expect, it } from 'vitest'

it.each([
  ['420', 420],
  ['12', 280],
  ['9000', 560],
  ['wide', null],
  [undefined, null],
])('reads the stored list width %j as %j', (value, width) => {
  expect(parseListWidth(value)).toBe(width)
})
