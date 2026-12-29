import type { Evidence, VariableQuestion } from '@src/domain/project'
import {
  compareProjects,
  countOpenQuestions,
  countUsedServices,
  findServiceName,
  groupEvidence,
  repositoryUrl,
  resourceName,
} from '@src/domain/project'
import type { ProjectState } from '@src/domain/projectState'
import { expect, it } from 'vitest'
import { createLink } from './graph/graphFixtures'

const VARIABLE: Evidence = {
  id: 'variable',
  repository: 'owner/app',
  commit: 'abc',
  file: '.env.example',
  line: 1,
  kind: 'variable',
  signal: 'API_KEY',
  url: 'https://github.com/owner/app',
  questionId: null,
}

it('lists active projects first, then by name', () => {
  const projects: { name: string; state: ProjectState }[] = [
    { name: 'alpha', state: 'archived' },
    { name: 'zeta', state: 'active' },
    { name: 'beta', state: 'paused' },
    { name: 'Gamma', state: 'active' },
  ]

  expect(projects.toSorted(compareProjects).map(({ name }) => name)).toEqual([
    'Gamma',
    'zeta',
    'beta',
    'alpha',
  ])
})

it('counts the questions still open across projects', () => {
  const openQuestion: VariableQuestion = {
    id: 'question',
    kind: 'variable',
    signal: 'API_KEY',
    file: '.env.example',
    line: 1,
    url: 'https://github.com/owner/one',
    isDismissed: false,
  }
  const dismissedQuestion = { ...openQuestion, isDismissed: true }

  expect(
    countOpenQuestions([
      { questions: [openQuestion, dismissedQuestion] },
      { questions: [openQuestion] },
    ]),
  ).toBe(2)
})

it('counts each service still in use once', () => {
  const removedLink = { ...createLink('stripe', 'payment'), isRejected: true }

  expect(
    countUsedServices([
      { links: [createLink('supabase', 'auth'), createLink('supabase', 'database')] },
      { links: [createLink('supabase', 'auth'), createLink('brevo', 'email'), removedLink] },
    ]),
  ).toBe(2)
})

it('names the resource of a link, or else where it is deployed', () => {
  const deployment: Evidence = { ...VARIABLE, kind: 'deployment', signal: 'app.vercel.app' }
  const unnamed = { value: null, detected: null, isCorrected: false }
  const named = { ...unnamed, value: 'main' }

  expect(resourceName({ resource: named, evidence: [deployment] })).toBe('main')
  expect(resourceName({ resource: unnamed, evidence: [VARIABLE, deployment] })).toBe(
    'app.vercel.app',
  )
  expect(resourceName({ resource: unnamed, evidence: [VARIABLE] })).toBeNull()
})

it('groups the evidence found in the same file', () => {
  const sender: Evidence = { ...VARIABLE, id: 'sender', signal: 'SENDER', line: 2 }
  const library: Evidence = { ...VARIABLE, id: 'library', kind: 'package', file: 'package.json' }
  const otherRepository: Evidence = { ...VARIABLE, id: 'other', repository: 'owner/api' }

  const groups = groupEvidence([VARIABLE, library, sender, otherRepository])

  expect(groups.map(({ items }) => items)).toEqual([
    [VARIABLE, sender],
    [library],
    [otherRepository],
  ])
})

it('finds the web address of a repository once it has been scanned', () => {
  const source: Evidence = { ...VARIABLE, kind: 'repository', url: 'https://code.example/app' }
  const project = { links: [{ evidence: [VARIABLE, source] }] }

  expect(repositoryUrl(project, 'owner/app')).toBe('https://code.example/app')
  expect(repositoryUrl(project, 'owner/api')).toBeNull()
})

it('names the service in use, leaving rejected ones aside', () => {
  const rejected = { ...createLink('netlify', 'hosting'), isRejected: true }
  const links = [rejected, createLink('vercel', 'hosting')]

  expect(findServiceName({ links }, 'hosting')).toBe('Vercel')
  expect(findServiceName({ links }, 'domain')).toBeNull()
})
