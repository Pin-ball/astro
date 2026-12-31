import { ConnectorError } from '@src/connectors/ConnectorError'
import type { Connector, SecuritySources } from '@src/connectors/contract'
import { forgetHandledActions, returnHandledActions } from '@src/db/actionDecisions'
import type { DatabaseSession } from '@src/db/client'
import { saveTokenExpiry } from '@src/db/connectors'
import { errorCode } from '@src/db/errorCode'
import { saveResources } from '@src/db/resources'
import { saveReading } from '@src/db/saveReading'
import type { PlatformStep, RepositoryStep, RunningStep } from '@src/db/scans'
import { claimStep, finishStep } from '@src/db/scans'
import { listActions, tokenActionId } from '@src/domain/attention'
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
  checkedAt: Date,
): Promise<void> {
  try {
    const expiresAt = (await findTokenExpiry?.()) ?? null
    await saveTokenExpiry(database, catalogKey, expiresAt)

    const tokens = expiresAt ? [{ platform: catalogKey, expiresAt }] : []
    const actionIds = [tokenActionId(catalogKey)]
    if (listActions([], tokens, new Date()).length > 0) {
      await returnHandledActions(database, actionIds, checkedAt)
    } else {
      await forgetHandledActions(database, actionIds)
    }
  } catch (error) {
    if (!(error instanceof ConnectorError)) throw error
  }
}

async function readAndSaveRepository(
  database: DatabaseSession,
  { connectors, security }: ScanSources,
  step: RepositoryStep,
): Promise<void> {
  const connector = connectors.find(({ catalogKey }) => catalogKey === step.repository.platform)
  if (!connector?.code) throw new ConnectorError('unauthorized')

  const [reading] = await Promise.all([
    readRepository(connector, { code: connector.code, security }, step.repository),
    updateTokenExpiry(database, connector, step.startedAt),
  ])
  await saveReading(database, step, reading)
}

async function readAndSavePlatform(
  database: DatabaseSession,
  { connectors }: ScanSources,
  step: PlatformStep,
): Promise<void> {
  const connector = connectors.find(({ catalogKey }) => catalogKey === step.platform)
  if (!connector?.listResources) throw new ConnectorError('unauthorized')

  await saveResources(database, step, await connector.listResources())
}

function readAndSave(
  database: DatabaseSession,
  sources: ScanSources,
  step: RunningStep,
): Promise<void> {
  return step.repository === null
    ? readAndSavePlatform(database, sources, step)
    : readAndSaveRepository(database, sources, step)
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
