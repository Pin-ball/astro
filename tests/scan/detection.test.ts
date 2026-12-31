import type { Transaction } from '@src/db/client'
import { expect, it } from 'vitest'
import { inRolledBackTransaction } from '../db/inRolledBackTransaction'
import { createAdvisory } from '../domain/securityFixtures'
import { fakeRepository } from './createFakePlatform'
import { trackAndScan } from './trackAndScan'

const LONG_AGO = new Date('2026-01-01T00:00:00Z')

function lockfileWith(version: string): string {
  return JSON.stringify({
    lockfileVersion: 3,
    packages: { '': { dependencies: { ws: version } }, 'node_modules/ws': { version } },
  })
}

function readFlaws(transaction: Transaction) {
  return transaction.orm.public.Vulnerability.orderBy((row) => row.advisoryId.asc())
    .select('id', 'advisoryId', 'version', 'severity', 'detectedAt')
    .all()
}

it(
  'keeps the detection date of a flaw through scans and updates, and dates the new ones',
  inRolledBackTransaction(async (transaction) => {
    const repository = fakeRepository({ files: { 'package-lock.json': lockfileWith('1.0.0') } })
    let advisories = [createAdvisory({ id: 'GHSA-a' }), createAdvisory({ id: 'GHSA-b' })]
    const scanAgain = await trackAndScan(transaction, [repository], {
      findAdvisories: async (packages) =>
        packages.map((installed) => ({ ...installed, advisories })),
      findSupportEnds: async () => [],
    })
    await transaction.orm.public.Vulnerability.where((row) => row.advisoryId.isNotNull()).updateAll(
      {
        detectedAt: LONG_AGO,
      },
    )
    const [kept] = await readFlaws(transaction)

    advisories = [
      createAdvisory({ id: 'GHSA-a', severity: 'low' }),
      createAdvisory({ id: 'GHSA-c' }),
    ]
    await scanAgain()
    const [updated, added, ...others] = await readFlaws(transaction)

    expect(updated).toEqual({ ...kept, severity: 'low' })
    expect(added).toMatchObject({ advisoryId: 'GHSA-c' })
    expect(added?.detectedAt.getTime()).toBeGreaterThan(LONG_AGO.getTime())
    expect(others).toEqual([])

    repository.files = { 'package-lock.json': lockfileWith('1.0.1') }
    await scanAgain()

    expect(await readFlaws(transaction)).toMatchObject([
      { advisoryId: 'GHSA-a', version: '1.0.1', detectedAt: LONG_AGO },
      { advisoryId: 'GHSA-c', version: '1.0.1', detectedAt: added?.detectedAt },
    ])
  }),
)
