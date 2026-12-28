import { projectNameRefusal, projectNamesFor } from '@src/domain/projectName'
import { describe, expect, it } from 'vitest'

describe('projectNamesFor', () => {
  it('goes from the shortest name to the most precise one', () => {
    expect(projectNamesFor('gitlab', 'group/team/app')).toEqual([
      'app',
      'group-team-app',
      'group-team-app-gitlab',
    ])
  })
})

describe('projectNameRefusal', () => {
  it.each([
    ['real-estate', undefined],
    ['astro.v2_beta', undefined],
    ['', 'name-missing'],
    ['two words', 'name-invalid'],
    ['école', 'name-invalid'],
    ['ASTRO', 'name-taken'],
  ])('answers %j with %j when astro exists', (name, refusal) => {
    expect(projectNameRefusal(name, ['astro'])).toBe(refusal)
  })
})
