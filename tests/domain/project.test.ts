import type { VariableQuestion } from '@src/domain/project'
import { compareProjects, countOpenQuestions } from '@src/domain/project'
import type { ProjectState } from '@src/domain/projectState'
import { expect, it } from 'vitest'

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
