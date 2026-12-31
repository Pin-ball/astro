import { canBeDisabled, listConnections } from '@src/domain/connection'
import type { ProjectState } from '@src/domain/projectState'
import type { Service, ServiceLink } from '@src/domain/service'
import { describePlatform } from '@src/domain/service'
import type { Usage } from '@src/domain/usage'
import { expect, it } from 'vitest'
import { createLink } from './graph/graphFixtures'

function useSupabase(project: string, usage: Usage, state: ProjectState = 'active'): ServiceLink {
  return {
    ...createLink('supabase', usage),
    project: { id: project, name: project, state, look: { kind: null, color: 'blue' } },
  }
}

it('names the projects of each service once, in order, archived ones aside', () => {
  const supabase: Service = {
    id: 'supabase',
    ...describePlatform('supabase'),
    links: [
      useSupabase('shop', 'storage'),
      useSupabase('pick', 'database'),
      useSupabase('pick', 'auth'),
      useSupabase('old', 'database', 'archived'),
    ],
  }
  const connections = listConnections([supabase], {
    configured: new Set(['neon']),
    disabled: new Set(['supabase']),
  })

  expect(connections).toContainEqual({
    catalogKey: 'supabase',
    name: 'Supabase',
    isConfigured: false,
    isDisabled: true,
    projectNames: ['pick', 'shop'],
  })
  expect(connections).toContainEqual({
    catalogKey: 'neon',
    name: 'Neon',
    isConfigured: true,
    isDisabled: false,
    projectNames: [],
  })
})

it.each([
  ['neon', true],
  ['clerk', true],
  ['github', false],
  ['gitlab', false],
  ['unknown', false],
])('lets %s be disabled: %s', (platform, expected) => {
  expect(canBeDisabled(platform)).toBe(expected)
})
