import { readAccessConfig } from '@src/config/readAccessConfig'
import { describe, expect, it } from 'vitest'

const VALID_ENV = {
  ASTRO_URL: 'https://astro.example',
  AUTH_SECRET: 'a'.repeat(32),
  AUTH_GITHUB_CLIENT_ID: 'client',
  AUTH_GITHUB_CLIENT_SECRET: 'client-secret',
  AUTH_GITHUB_OWNER_ID: '42',
}

describe('readAccessConfig', () => {
  it('names every missing variable', () => {
    expect(readAccessConfig({})).toEqual({ state: 'unusable', variables: Object.keys(VALID_ENV) })
  })

  it.each([
    'https://astro.example',
    'http://127.0.0.1:3000',
    'http://localhost:3000',
    'http://astro.localhost:3000',
  ])('accepts %s', (appUrl) => {
    expect(readAccessConfig({ ...VALID_ENV, ASTRO_URL: appUrl }).state).toBe('ready')
  })

  it.each([
    ['ASTRO_URL', 'http://astro.example'],
    ['ASTRO_URL', 'http://astrolocalhost'],
    ['ASTRO_URL', 'https://astro.example/path'],
    ['AUTH_SECRET', 'a'.repeat(31)],
    ['AUTH_GITHUB_OWNER_ID', 'a-login'],
    ['AUTH_GITHUB_OWNER_ID', '0'],
  ])('refuses %s=%s', (variable, value) => {
    expect(readAccessConfig({ ...VALID_ENV, [variable]: value })).toEqual({
      state: 'unusable',
      variables: [variable],
    })
  })
})
