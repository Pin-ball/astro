import { createUntrackCommand } from '@src/domain/createUntrackCommand'
import { expect, it } from 'vitest'

it.each([
  ['apps/web/.env', 'git rm --cached -- apps/web/.env'],
  ['my app/.env', "git rm --cached -- 'my app/.env'"],
  ["it's $(id)/.env", "git rm --cached -- 'it'\\''s $(id)/.env'"],
])('quotes %s when the shell would read it differently', (path, command) => {
  expect(createUntrackCommand(path)).toBe(command)
})
