import { buildGraph } from '@src/domain/graph/buildGraph'
import { affectedProjectIds, usedServiceIds } from '@src/domain/graph/impact'
import { expect, it } from 'vitest'
import { createLink, createProject } from './graphFixtures'

const GRAPH = buildGraph([
  createProject({
    name: 'shop',
    links: [
      createLink('brevo', 'email'),
      createLink('supabase', 'auth'),
      createLink('supabase', 'database'),
    ],
  }),
  createProject({ name: 'blog', links: [createLink('brevo', 'email')] }),
  createProject({ name: 'old', state: 'archived', links: [createLink('brevo', 'email')] }),
])

it('lists each project a service affects, once and without the archived ones', () => {
  expect(affectedProjectIds(GRAPH, 'brevo')).toEqual(['shop', 'blog'])
  expect(affectedProjectIds(GRAPH, 'supabase')).toEqual(['shop'])
})

it('lists each service a project uses, once', () => {
  expect(usedServiceIds(GRAPH, 'shop')).toEqual(['brevo', 'supabase'])
})
