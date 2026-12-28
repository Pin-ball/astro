import { compareProjects } from '@src/domain/project'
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
