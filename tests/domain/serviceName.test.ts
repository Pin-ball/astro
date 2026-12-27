import { serviceNameRefusal } from '@src/domain/serviceName'
import { describe, expect, it } from 'vitest'

describe('serviceNameRefusal', () => {
  it.each([
    ['Plausible', undefined],
    [' ', 'name-missing'],
    ['github', 'name-taken'],
    ['mon  hébergeur', 'name-taken'],
  ])('answers %j with %j when « Mon Hebergeur » exists', (name, refusal) => {
    expect(serviceNameRefusal(name, ['Mon Hebergeur'])).toBe(refusal)
  })
})
