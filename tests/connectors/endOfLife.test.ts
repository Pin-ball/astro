import { findSupportEnds } from '@src/connectors/endOfLife/findSupportEnds'
import type { Runtime } from '@src/domain/supportEnd'
import { afterEach, expect, it, vi } from 'vitest'
import { answerRequests } from './answerRequests'

const RELEASES = [
  { name: '27', isLts: false, isEol: false, eolFrom: null },
  { name: '26', isLts: true, isEol: false, eolFrom: '2029-04-30' },
  { name: '20', isLts: true, isEol: true, eolFrom: '2026-04-30' },
]

function nodeVersion(version: string): Runtime {
  return { product: 'nodejs', version, url: 'https://code.example/.nvmrc' }
}

afterEach(() => vi.unstubAllGlobals())

it('dates the end of each version, and leaves out those without a date', async () => {
  answerRequests('https://endoflife.date/api/v1/products', {
    '/nodejs/': { body: { result: { releases: RELEASES } } },
  })

  const supportEnds = await findSupportEnds(['20', '26', '27', '99'].map(nodeVersion))

  expect(supportEnds).toEqual([
    { ...nodeVersion('20'), endsAt: new Date('2026-04-30'), advisedVersion: '26' },
    { ...nodeVersion('26'), endsAt: new Date('2029-04-30'), advisedVersion: null },
  ])
})
