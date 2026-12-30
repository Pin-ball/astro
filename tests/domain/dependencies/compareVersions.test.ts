import { compareVersions } from '@src/domain/dependencies/compareVersions'
import { expect, it } from 'vitest'

it('orders versions as semantic versioning does', () => {
  const ordered = [
    '1.0.0-alpha',
    '1.0.0-alpha.1',
    '1.0.0-alpha.beta',
    '1.0.0-beta.2',
    '1.0.0-beta.11',
    '1.0.0-rc-x.1',
    '1.0.0',
    '1.9.0',
    '1.10.0',
    '2.0.0',
  ]

  expect(ordered.toReversed().toSorted(compareVersions)).toEqual(ordered)
  expect(compareVersions('1.0.0+build', '1.0.0')).toBe(0)
})
