import type { MeasureReading, ResourceReading } from '@src/domain/resource'
import type { DatabaseSession, Transaction } from './client'
import { readDisabledPlatforms } from './connectors'
import { lockScans } from './lockTable'
import type { PlatformStep } from './scans'
import { finishStep, isStillClaimed } from './scans'

async function replaceMeasures(
  transaction: Transaction,
  resourceId: string,
  measures: readonly MeasureReading[],
  readAt: Date,
): Promise<void> {
  const { Measure } = transaction.orm.public

  await Measure.where({ resourceId }).deleteAll()
  await Measure.createAll(measures.map((measure) => ({ ...measure, resourceId, readAt })))
}

async function saveResource(
  transaction: Transaction,
  platform: string,
  { externalId, measures, ...description }: ResourceReading,
  readAt: Date,
): Promise<void> {
  const { Resource } = transaction.orm.public
  const values = { ...description, readAt, missingSince: null }

  const known = await Resource.where({ platform, externalId }).first()
  const { id } = known ?? (await Resource.create({ platform, externalId, ...values }))
  if (known) await Resource.where({ id }).updateFirst(values)

  if (measures) await replaceMeasures(transaction, id, measures, readAt)
}

async function markMissing(
  transaction: Transaction,
  platform: string,
  readings: readonly ResourceReading[],
  readAt: Date,
): Promise<void> {
  const { Resource } = transaction.orm.public
  const foundIds = new Set(readings.map(({ externalId }) => externalId))

  for (const { id, externalId, missingSince } of await Resource.where({ platform }).all()) {
    if (foundIds.has(externalId)) continue

    await Resource.where({ id }).updateFirst({ readAt, missingSince: missingSince ?? readAt })
  }
}

export async function saveResources(
  database: DatabaseSession,
  step: PlatformStep,
  readings: readonly ResourceReading[],
): Promise<void> {
  const { platform } = step

  await database.transaction(async (transaction) => {
    if (!(await isStillClaimed(transaction, step))) return
    await lockScans(transaction)

    const disabledPlatforms = await readDisabledPlatforms(transaction)
    if (!disabledPlatforms.has(platform)) {
      const readAt = new Date()
      for (const reading of readings) await saveResource(transaction, platform, reading, readAt)
      await markMissing(transaction, platform, readings, readAt)
    }

    await finishStep(transaction, step, {
      state: 'done',
      isPartial: readings.some(({ measures }) => measures === null),
    })
  })
}
