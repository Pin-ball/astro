import { findCompetingLockfiles } from '@src/domain/dependencies/findCompetingLockfiles'
import { expect, it } from 'vitest'

it('finds the lockfiles of two managers in one folder only', () => {
  const competing = ['package-lock.json', 'pnpm-lock.yaml']
  const alone = ['web/package-lock.json', 'web/npm-shrinkwrap.json', 'api/yarn.lock']

  expect(findCompetingLockfiles([...competing, ...alone])).toEqual(competing)
})
