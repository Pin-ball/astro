import type { ScanWindow } from '@src/domain/news'
import { RefusalError } from '@src/domain/refusal'
import type { RepositoryReference } from '@src/domain/repositoryReading'
import type { Rescan, SavedScan, StepFailure } from '@src/domain/scan'
import type { DatabaseSession, Transaction } from './client'
import { lockScans } from './lockTable'

export type RunningStep = {
  readonly id: string
  readonly scanId: string
  readonly startedAt: Date
  readonly repository: RepositoryReference & {
    readonly id: string
    readonly platform: string
  }
}

export type StepOutcome = {
  readonly state: 'done' | 'failed'
  readonly failure?: StepFailure
  readonly isPartial?: boolean
  readonly newServices?: number
  readonly missingServices?: number
  readonly resolvedActions?: number
  readonly hasNewCode?: boolean
  readonly hasNewVersion?: boolean
}

const ABANDONED_AFTER_MS = 2 * 60 * 1000

async function closeFinishedScan(transaction: Transaction, id: string): Promise<void> {
  await lockScans(transaction)

  const remainingStep = await transaction.orm.public.ScanStep.where({ scanId: id })
    .where((step) => step.state.in(['pending', 'running']))
    .first()
  if (remainingStep) return

  await transaction.orm.public.Scan.where({ id }).updateFirst({ finishedAt: new Date() })
}

async function findResumableScan(transaction: Transaction, trackedIds: ReadonlySet<string>) {
  const activeScans = transaction.orm.public.Scan.where({ finishedAt: null })
  const scan = await activeScans.first()
  if (!scan) return null

  const pendingSteps = transaction.orm.public.ScanStep.where({ scanId: scan.id, state: 'pending' })
  for (const { id, repositoryId } of await pendingSteps.all()) {
    if (!trackedIds.has(repositoryId)) await pendingSteps.where({ id }).deleteFirst()
  }
  await closeFinishedScan(transaction, scan.id)

  return activeScans.first()
}

async function addMissingSteps(
  transaction: Transaction,
  scanId: string,
  repositoryIds: readonly string[],
): Promise<void> {
  const steps = await transaction.orm.public.ScanStep.where({ scanId }).all()
  const plannedIds = new Set(steps.map(({ repositoryId }) => repositoryId))
  const missingIds = repositoryIds.filter((id) => !plannedIds.has(id))
  await transaction.orm.public.ScanStep.createAll(
    missingIds.map((repositoryId) => ({ scanId, repositoryId })),
  )
}

export async function startScan(database: DatabaseSession): Promise<string> {
  return database.transaction(async (transaction) => {
    await lockScans(transaction)
    const repositories = await transaction.orm.public.Repository.where({ isTracked: true })
      .orderBy((repository) => repository.fullName.asc())
      .all()
    if (repositories.length === 0) throw new RefusalError('repository-missing')

    const trackedIds = new Set(repositories.map(({ id }) => id))
    const { id: scanId } =
      (await findResumableScan(transaction, trackedIds)) ??
      (await transaction.orm.public.Scan.create({}))

    await addMissingSteps(transaction, scanId, [...trackedIds])

    return scanId
  })
}

export async function rescanProjects(
  database: DatabaseSession,
  projectIds: readonly string[],
): Promise<Rescan> {
  return database.transaction(async (transaction) => {
    await lockScans(transaction)
    const { ProjectRepository, Repository, Scan, ScanStep } = transaction.orm.public
    const attachments = await ProjectRepository.where((row) => row.projectId.in(projectIds)).all()
    const repositories = await Repository.where({ isTracked: true })
      .where((row) => row.id.in(attachments.map(({ repositoryId }) => repositoryId)))
      .all()
    if (repositories.length === 0) throw new RefusalError('repository-missing')

    const latestScan = await Scan.orderBy((row) => row.id.desc()).first()
    const { id: scanId } = latestScan ?? (await Scan.create({}))
    const repositoryIds = repositories.map(({ id }) => id)

    await ScanStep.where({ scanId })
      .where((step) => step.repositoryId.in(repositoryIds))
      .where((step) => step.state.in(['done', 'failed']))
      .deleteAll()
    await addMissingSteps(transaction, scanId, repositoryIds)

    await Scan.where({ id: scanId }).updateFirst({ finishedAt: null })

    return { scanId, repositoryIds }
  })
}

export async function readScan(
  database: DatabaseSession,
  scanId?: string,
): Promise<SavedScan | undefined> {
  const scans = database.orm.public.Scan
  const [scan, firstScan] = await Promise.all([
    (scanId === undefined ? scans : scans.where({ id: scanId }))
      .orderBy((row) => row.id.desc())
      .include('steps')
      .first(),
    scans
      .orderBy((row) => row.id.asc())
      .select('id')
      .first(),
  ])
  if (!scan) return undefined

  return {
    id: scan.id,
    isFirst: scan.id === firstScan?.id,
    startedAt: scan.startedAt.toISOString(),
    finishedAt: scan.finishedAt?.toISOString() ?? null,
    steps: scan.steps.map((step) => ({
      repositoryId: step.repositoryId,
      state: step.state,
      failure: step.failure,
      isPartial: step.isPartial,
      newServices: step.newServices,
      missingServices: step.missingServices,
      resolvedActions: step.resolvedActions,
      hasNewCode: step.hasNewCode,
      hasNewVersion: step.hasNewVersion,
    })),
  }
}

export async function readScanWindow(database: DatabaseSession): Promise<ScanWindow | undefined> {
  const [scan, previousScan] = await database.orm.public.Scan.orderBy((row) => row.id.desc())
    .select('startedAt', 'finishedAt')
    .limit(2)
    .all()

  return scan && previousScan ? { ...scan, previousStartedAt: previousScan.startedAt } : undefined
}

export async function claimStep(
  database: DatabaseSession,
  scanId: string,
): Promise<RunningStep | undefined> {
  return database.transaction(async (transaction) => {
    const startedAt = new Date()
    const abandonedBefore = new Date(startedAt.getTime() - ABANDONED_AFTER_MS)
    const steps = transaction.orm.public.ScanStep.where({ scanId })
      .orderBy((step) => step.id.asc())
      .forUpdate({ skipLocked: true })
    const claimedStep =
      (await steps.where({ state: 'pending' }).first()) ??
      (await steps
        .where({ state: 'running' })
        .where((step) => step.startedAt.lt(abandonedBefore))
        .first())
    if (!claimedStep) return undefined

    const { id, repositoryId } = claimedStep
    await transaction.orm.public.ScanStep.where({ id }).updateFirst({ state: 'running', startedAt })
    const repository = await transaction.orm.public.Repository.where({
      id: repositoryId,
    }).firstOrThrow()

    return { id, scanId, startedAt, repository }
  })
}

export async function isStillClaimed(
  transaction: Transaction,
  { id, startedAt }: RunningStep,
): Promise<boolean> {
  const step = await transaction.orm.public.ScanStep.where({ id, state: 'running', startedAt })
    .forUpdate()
    .first()

  return step !== null
}

export async function finishStep(
  database: DatabaseSession,
  step: RunningStep,
  outcome: StepOutcome,
): Promise<void> {
  await database.transaction(async (transaction) => {
    if (!(await isStillClaimed(transaction, step))) return

    await transaction.orm.public.ScanStep.where({ id: step.id }).updateFirst({
      ...outcome,
      finishedAt: new Date(),
    })
    await closeFinishedScan(transaction, step.scanId)
  })
}
