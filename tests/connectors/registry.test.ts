import { connectPlatforms } from '@src/connectors/registry'
import { expect, it } from 'vitest'

it('connects only the platforms with a token', () => {
  const github = { catalogKey: 'github' }
  const gitlab = { catalogKey: 'gitlab' }

  expect(connectPlatforms({})).toEqual([])
  expect(connectPlatforms({ gitlab: 'token' })).toMatchObject([gitlab])
  expect(connectPlatforms({ github: 'token', gitlab: 'token' })).toMatchObject([github, gitlab])
})
