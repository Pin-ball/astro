import { ConnectorError } from '@src/connectors/ConnectorError'
import type { Connector, SecuritySources } from '@src/connectors/contract'
import type { DatabaseSession } from '@src/db/client'
import { errorCode } from '@src/db/errorCode'
import { saveReading } from '@src/db/saveReading'
import type { RunningStep } from '@src/db/scans'
import { claimStep, finishStep } from '@src/db/scans'
import { saveTokenExpiry } from '@src/db/tokens'
import type { StepFailure } from '@src/domain/scan'
import { forgetSolvedActions } from './forgetSolvedActions'
import { readRepository } from './readRepository'

export type ScanSources = {
  readonly connectors: readonly Connector[]
  readonly security: SecuritySources
}

async function updateTokenExpiry(
  database: DatabaseSession,
  { catalogKey, findTokenExpiry }: Connector,
): Promise<void> {
  try {
    await saveTokenExpiry(database, catalogKey, (await findTokenExpiry?.()) ?? null)
  } catch (error) {
    if (!(error instanceof ConnectorError)) throw error
  }
}

async function readAndSave(
  database: DatabaseSession,
  { connectors, security }: ScanSources,
  step: RunningStep,
): Promise<void> {
  const connector = connectors.find(({ catalogKey }) => catalogKey === step.repository.platform)
  if (!connector?.code) throw new ConnectorError('unauthorized')

  const [reading] = await Promise.all([
    readRepository(connector, { code: connector.code, security }, step.repository),
    updateTokenExpiry(database, connector),
  ])
  await saveReading(database, step, reading)
}

function failureOf(error: unknown): StepFailure {
  if (error instanceof ConnectorError) return error.failure

  console.error(`Scan step failed: ${errorCode(error)}`)
  return 'unexpected'
}

export async function runStep(
  database: DatabaseSession,
  sources: ScanSources,
  scanId: string,
): Promise<boolean> {
  const step = await claimStep(database, scanId)
  if (!step) return false

  try {
    await readAndSave(database, sources, step)
    await forgetSolvedActions(database, sources.connectors)
  } catch (error) {
    await finishStep(database, step, { state: 'failed', failure: failureOf(error) })
  }

  return true
}
