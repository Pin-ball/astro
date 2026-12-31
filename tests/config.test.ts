import { readConfig } from '@src/config/readConfig'
import { describe, expect, it } from 'vitest'

const DATABASE_URL = 'postgresql://user:hidden@localhost:5432/astro'

describe('readConfig', () => {
  it('starts without any variable', () => {
    expect(readConfig({})).toEqual({ databaseUrl: undefined, tokens: {} })
  })

  it('reads the database URL', () => {
    expect(readConfig({ DATABASE_URL }).databaseUrl).toBe(DATABASE_URL)
  })

  it.each(['user:hidden@localhost', 'https://user:hidden@localhost'])(
    'refuses an invalid database URL without revealing it: %s',
    (invalidUrl) => {
      const read = () => readConfig({ DATABASE_URL: invalidUrl })

      expect(read).toThrow('DATABASE_URL')
      expect(read).not.toThrow('hidden')
    },
  )

  it('keeps only the tokens that are set', () => {
    const { tokens } = readConfig({
      GITHUB_TOKEN: 'github',
      GITLAB_TOKEN: 'gitlab',
      BREVO_API_KEY: ' ',
    })

    expect(tokens).toEqual({ github: 'github', gitlab: 'gitlab' })
  })

  it('reads one named key per Clerk application', () => {
    const { tokens } = readConfig({ CLERK_SECRET_KEYS: 'pick:first, shop : second ,third,' })

    expect(tokens.clerk).toEqual([
      { name: 'pick', secretKey: 'first' },
      { name: 'shop', secretKey: 'second' },
      { name: null, secretKey: 'third' },
    ])
  })

  it('never takes a secret key for the name of an application', () => {
    const { tokens } = readConfig({ CLERK_SECRET_KEYS: 'sk_live_first:pick' })

    expect(tokens.clerk).toEqual([{ name: null, secretKey: 'pick' }])
  })

  it('needs the three OVH keys together', () => {
    const partial = { OVH_APPLICATION_KEY: 'key', OVH_APPLICATION_SECRET: 'secret' }

    expect(readConfig(partial).tokens).toEqual({})
    expect(readConfig({ ...partial, OVH_CONSUMER_KEY: 'consumer' }).tokens).toEqual({
      ovh: { applicationKey: 'key', applicationSecret: 'secret', consumerKey: 'consumer' },
    })
  })
})
