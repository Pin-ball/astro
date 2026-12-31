import { buildGraph, filterGraph } from '@src/domain/graph/buildGraph'
import { expect, it } from 'vitest'
import { buildProject, createLink, createProject, ids } from './graphFixtures'

it('merges the links of a project to the same service', () => {
  const { services, links } = buildGraph([
    buildProject('app', [
      ['supabase', 'auth'],
      ['supabase', 'database'],
    ]),
  ])

  expect(links).toEqual([
    {
      projectId: 'app',
      serviceId: 'supabase',
      usages: ['database', 'auth'],
      environments: [],
      isToCheck: false,
      severity: null,
      level: null,
    },
  ])
  expect(services).toMatchObject([{ id: 'supabase', usages: ['database', 'auth'] }])
})

it('keeps only the usages the projects really have', () => {
  const { services } = buildGraph([buildProject('app', [['supabase', 'storage']])])

  expect(services).toMatchObject([{ usages: ['storage'] }])
})

it('falls back to what a service offers when its usage is unknown', () => {
  const { services } = buildGraph([buildProject('app', [['supabase', null]])])

  expect(services).toMatchObject([{ usages: ['database', 'auth', 'storage'] }])
})

it('leaves out archived projects, removed links and the services only they use', () => {
  const removedLink = { ...createLink('sentry', 'errorTracking'), isRejected: true }
  const graph = buildGraph([
    buildProject('old', [['brevo', 'email']], 'archived'),
    createProject({ name: 'app', links: [createLink('neon', 'database'), removedLink] }),
  ])

  expect(ids(graph.projects)).toEqual(['app'])
  expect(ids(graph.services)).toEqual(['neon'])
})

it('keeps only what the chosen usages connect', () => {
  const graph = buildGraph([
    buildProject('shop', [
      ['neon', 'database'],
      ['brevo', 'email'],
    ]),
    buildProject('blog', [['brevo', 'email']]),
    buildProject('empty', []),
  ])
  const filtered = filterGraph(graph, ['database'])

  expect(ids(filtered.projects)).toEqual(['shop'])
  expect(ids(filtered.services)).toEqual(['neon'])
  expect(filterGraph(graph, [])).toBe(graph)
})

it('finds a service of unknown usage under each usage it offers', () => {
  const graph = buildGraph([buildProject('app', [['supabase', null]])])

  expect(ids(filterGraph(graph, ['auth']).projects)).toEqual(['app'])
  expect(ids(filterGraph(graph, ['email']).projects)).toEqual([])
})

it('counts every project of a service, whatever the filter', () => {
  const graph = buildGraph([
    buildProject('shop', [['supabase', 'auth']]),
    buildProject('blog', [['supabase', 'database']]),
  ])

  expect(filterGraph(graph, ['auth']).services).toMatchObject([{ projectCount: 2 }])
})

it('says when the version of a hosted project is unknown', () => {
  const { projects } = buildGraph([
    buildProject('site', [['vercel', 'hosting']]),
    buildProject('library', [['github', 'repository']]),
  ])

  expect(projects).toMatchObject([{ production: { kind: 'unknown' } }, { production: null }])
})
