import { resolveChosenUsage } from '@src/components/services/resolveChosenUsage'
import type { Usage } from '@src/domain/usage'
import { expect, it } from 'vitest'

it.each<[string, readonly Usage[], string, string]>([
  ['chooses the only usage', ['email'], '', 'email'],
  ['keeps a usage still offered', ['database', 'auth'], 'auth', 'auth'],
  ['forgets a usage no longer offered', ['database', 'auth'], 'email', ''],
])('%s', (_, usages, chosenUsage, usage) => {
  expect(resolveChosenUsage(usages, chosenUsage)).toBe(usage)
})
