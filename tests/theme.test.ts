import { parseTheme } from '@src/preferences/theme'
import { expect, it } from 'vitest'

it.each([
  ['light', 'light'],
  ['sepia', 'dark'],
  [undefined, 'dark'],
])('reads the stored theme %j as %j', (value, theme) => {
  expect(parseTheme(value)).toBe(theme)
})
