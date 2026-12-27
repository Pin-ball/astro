import { toEnvReader } from '@src/lib/env'
import { describe, expect, it } from 'vitest'

describe('toEnvReader', () => {
  it('returns trimmed values', () => {
    expect(toEnvReader({ KEY: '  value \n' }).string('KEY').required()).toBe('value')
  })

  it('falls back on optional values that are missing or blank', () => {
    const env = toEnvReader({ BLANK: '   ' })
    expect(env.string('BLANK').optional('fallback')).toBe('fallback')
    expect(env.string('ABSENT').optional('fallback')).toBe('fallback')
    expect(env.string('ABSENT').optional()).toBe('')
  })

  it('lists required keys that are missing or blank, without optional ones', () => {
    const env = toEnvReader({ PRESENT: 'yes', BLANK: '' })
    env.string('PRESENT').required()
    env.string('BLANK').required()
    env.string('ABSENT').required()
    env.string('OPTIONAL').optional()
    expect(env.missing()).toEqual(['BLANK', 'ABSENT'])
  })
})
