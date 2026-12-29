import { ConnectorError } from '@src/connectors/ConnectorError'
import type { Connector } from '@src/connectors/contract'
import type { DatabaseSession } from '@src/db/client'
import { errorCode } from '@src/db/errorCode'
import { saveReading } from '@src/db/saveReading'
import type { RunningStep } from '@src/db/scans'
import { claimStep, finishStep } from '@src/db/scans'
import type { StepFailure } from '@src/domain/scan'
import { readRepository } from './readRepository'

async function readAndSave(
  database: DatabaseSession,
  connectors: readonly Connector[],
  step: RunningStep,
): Promise<void> {
  const connector = connectors.find(({ catalogKey }) => catalogKey === step.repository.platform)
  if (!connector?.code) throw new ConnectorError('unauthorized')

  const reading = await readRepository(connector, connector.code, step.repository)
  await saveReading(database, step, reading)
}

function failureOf(error: unknown): StepFailure {
  if (error instanceof ConnectorError) return error.failure

  console.error(`Scan step failed: ${errorCode(error)}`)
  return 'unexpected'
}

export async function runStep(
  database: DatabaseSession,
  connectors: readonly Connector[],
  scanId: string,
): Promise<boolean> {
  const step = await claimStep(database, scanId)
  if (!step) return false

  try {
    await readAndSave(database, connectors, step)
  } catch (error) {
    await finishStep(database, step, { state: 'failed', failure: failureOf(error) })
  }

  return true
}
