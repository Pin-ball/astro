import { listActions } from '@src/domain/attention'
import type { Graph } from '@src/domain/graph/buildGraph'
import { buildGraph, filterGraph } from '@src/domain/graph/buildGraph'
import type { Emphasis } from '@src/domain/graph/emphasis'
import { focusOn, highlightGraph } from '@src/domain/graph/emphasis'
import type { VariableQuestion } from '@src/domain/project'
import { describePlatform } from '@src/domain/service'
import { expect, it } from 'vitest'
import { createKnownAdvisory, createRepository, createVulnerablePackage } from '../securityFixtures'
import { buildProject, createLink, createProject } from './graphFixtures'

const QUESTION: VariableQuestion = {
  id: 'question',
  kind: 'variable',
  signal: 'API_KEY',
  file: '.env.example',
  line: 1,
  url: 'https://github.com/owner/app',
  isDismissed: false,
}

const GRAPH: Graph = buildGraph([
  createProject({
    name: 'shop',
    links: [
      createLink('github', 'repository'),
      createLink('brevo', 'email'),
      createLink('stripe', 'payment'),
    ],
  }),
  createProject({
    name: 'blog',
    links: [createLink('github', 'repository'), createLink('brevo', 'email')],
  }),
])

const ids = (emphasis: Emphasis): string[] => [...emphasis.ids].toSorted()

it('focuses on an item and what it is linked to', () => {
  expect(ids(focusOn(GRAPH, 'brevo'))).toEqual(['blog', 'brevo', 'shop'])
  expect(ids(focusOn(GRAPH, 'blog'))).toEqual(['blog', 'brevo', 'github'])
})

it('highlights shared services, without repositories and hosting', () => {
  const highlighted = highlightGraph(GRAPH, 'shared')

  expect(highlighted.count).toBe(1)
  expect(ids(highlighted)).toEqual(['blog', 'brevo', 'shop'])
  expect(highlighted.links.size).toBe(2)
})

it('keeps shared services with another usage or an unknown one', () => {
  const uses = [
    ['github', 'repository'],
    ['github', 'auth'],
    ['supabase', null],
  ] as const
  const graph = buildGraph([buildProject('shop', uses), buildProject('blog', uses)])

  expect(ids(highlightGraph(graph, 'shared'))).toEqual(['blog', 'github', 'shop', 'supabase'])
})

it('highlights the services of an environment, and those used in all of them', () => {
  const production = createLink('neon', 'database', 'production')
  const everywhere = createLink('brevo', 'email', 'all')
  const unknown = createLink('sentry', 'errorTracking')
  const graph = buildGraph([
    createProject({ name: 'shop', links: [production, everywhere, unknown] }),
    createProject({ name: 'blog', links: [production] }),
  ])
  const highlighted = highlightGraph(graph, 'production')

  expect(highlighted.count).toBe(2)
  expect(ids(highlighted)).toEqual(['blog', 'brevo', 'neon', 'shop'])
  expect(ids(highlightGraph(graph, 'preview'))).toEqual(['brevo', 'shop'])
})

it('highlights missing services, unknown usages and variables without service', () => {
  const highlighted = highlightGraph(
    buildGraph([
      createProject({
        name: 'missing',
        links: [{ ...createLink('neon', 'database'), missingSince: new Date() }],
      }),
      createProject({ name: 'unknown', links: [createLink('supabase', null)] }),
      createProject({
        name: 'question',
        links: [createLink('sentry', 'errorTracking')],
        questions: [QUESTION, { ...QUESTION, id: 'dismissed', isDismissed: true }],
      }),
      createProject({ name: 'fine', links: [createLink('brevo', 'email')] }),
    ]),
    'toCheck',
  )

  expect(highlighted.count).toBe(3)
  expect(ids(highlighted)).toEqual(['missing', 'neon', 'question', 'supabase', 'unknown'])
})

it('highlights what has a pending action, and leaves out what is set aside', () => {
  const missingLink = { ...createLink('neon', 'database'), missingSince: new Date() }
  const projects = [
    createProject({ name: 'missing', links: [missingLink, createLink('brevo', 'email')] }),
    createProject({ name: 'question', questions: [QUESTION] }),
    createProject({ name: 'fine', links: [createLink('brevo', 'email')] }),
  ]
  const actions = listActions(projects, [], new Date())
  const highlighted = highlightGraph(buildGraph(projects, actions), 'toDo')

  expect(highlighted.count).toBe(2)
  expect(ids(highlighted)).toEqual(['missing', 'neon', 'question'])
  expect(highlightGraph(buildGraph(projects), 'toDo').count).toBe(0)
})

it('highlights nothing when there is nothing to check', () => {
  expect(highlightGraph(GRAPH, 'toCheck')).toMatchObject({ count: 0 })
})

it('highlights vulnerable projects, linked only to the service of the package', () => {
  const evidence = {
    id: 'evidence',
    repository: 'owner/shop',
    commit: null,
    file: 'package.json',
    line: 1,
    kind: 'package' as const,
    signal: 'stripe',
    url: 'https://github.com/owner/shop',
    questionId: null,
  }
  const inDevelopment = createVulnerablePackage({ isProduction: false })
  const graph = buildGraph([
    createProject({
      name: 'shop',
      repositories: [
        createRepository({
          vulnerablePackages: [
            createVulnerablePackage(),
            createVulnerablePackage({
              name: 'stripe',
              advisories: [createKnownAdvisory({ severity: 'high' })],
            }),
          ],
        }),
      ],
      links: [
        createLink('brevo', 'email'),
        { ...createLink('stripe', 'payment'), evidence: [evidence] },
      ],
    }),
    createProject({
      name: 'blog',
      repositories: [createRepository({ vulnerablePackages: [inDevelopment] })],
      links: [createLink('brevo', 'email')],
    }),
  ])

  const highlighted = highlightGraph(graph, 'vulnerable')

  expect(highlighted.count).toBe(1)
  expect(ids(highlighted)).toEqual(['shop', 'stripe'])
  expect(graph.projects).toMatchObject([
    { name: 'shop', severity: 'critical', vulnerableDependencyCount: 2 },
    { name: 'blog', severity: null, vulnerableDependencyCount: 0 },
  ])
  expect(graph.services.map(({ id, severity }) => [id, severity])).toEqual([
    ['brevo', null],
    ['stripe', 'high'],
  ])
})

it('forgets the severity and level of a service whose vulnerable link is filtered out', () => {
  const sharedLink = { projectId: 'shop', serviceId: 'supabase', environments: [] }
  const graph: Graph = {
    projects: [],
    services: [
      {
        id: 'supabase',
        ...describePlatform('supabase'),
        projectCount: 2,
        severity: 'critical',
        level: 'critical',
      },
    ],
    links: [
      {
        ...sharedLink,
        usages: ['auth'],
        isToCheck: false,
        severity: 'critical',
        level: 'critical',
      },
      {
        ...sharedLink,
        projectId: 'blog',
        usages: ['database'],
        isToCheck: false,
        severity: 'moderate',
        level: 'low',
      },
    ],
  }

  expect(filterGraph(graph, ['database']).services).toMatchObject([
    { severity: 'moderate', level: 'low' },
  ])
})
