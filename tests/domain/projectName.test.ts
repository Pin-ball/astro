import { projectNameRefusal } from '@src/domain/projectName'
import { describe, expect, it } from 'vitest'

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
