import { arrangeGraph } from '@src/domain/graph/arrangeGraph'
import { buildGraph, filterGraph } from '@src/domain/graph/buildGraph'
import { expect, it } from 'vitest'
import { buildProject, ids } from './graphFixtures'

it('puts repository, hosting and domain before the projects, the rest after', () => {
  const { upstream, downstream } = arrangeGraph(
    buildGraph([
      buildProject('app', [
        ['github', 'repository'],
        ['vercel', 'hosting'],
        ['ovh', 'domain'],
        ['neon', 'database'],
      ]),
    ]),
  )

  expect(upstream.map(({ key }) => key).toSorted()).toEqual(['domain', 'hosting', 'repository'])
  expect(downstream.map(({ key }) => key)).toEqual(['database'])
})

it('groups projects by hosting, whatever the filter, and paused ones last', () => {
  const graph = buildGraph([
    buildProject('paused', [['vercel', 'hosting']], 'paused'),
    buildProject('code', [['neon', 'database']]),
    buildProject('site', [
      ['vercel', 'hosting'],
      ['neon', 'database'],
    ]),
  ])
  const groupsOf = (shown: typeof graph) =>
    arrangeGraph(shown).projects.map(({ key, items }) => [key, ids(items)])

  expect(groupsOf(graph)).toEqual([
    ['hosted', ['site']],
    ['unhosted', ['code']],
    ['paused', ['paused']],
  ])
  expect(groupsOf(filterGraph(graph, ['database']))).toEqual([
    ['hosted', ['site']],
    ['unhosted', ['code']],
  ])
})

it('brings the projects that share a service together', () => {
  const { projects } = arrangeGraph(
    buildGraph([
      buildProject('a', [['neon', 'database']]),
      buildProject('b', [['brevo', 'email']]),
      buildProject('c', [['neon', 'database']]),
      buildProject('d', [['brevo', 'email']]),
    ]),
  )
  const order = projects.flatMap(({ items }) => ids(items)).join('')

  expect(order).toMatch(/^(ac|ca|bd|db){2}$/)
})
