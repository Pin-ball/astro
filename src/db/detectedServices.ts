import type { LinkMatch } from '@src/domain/detection/matchUsages'
import { matchUsages } from '@src/domain/detection/matchUsages'
import type {
  EvidenceReading,
  RepositoryReading,
  ServiceReading,
} from '@src/domain/repositoryReading'
import type { Usage } from '@src/domain/usage'
import type { Transaction } from './client'
import type { DetectionTarget } from './questions'
import { saveQuestions } from './questions'
import { findOrCreateCatalogService } from './services'

type ServiceChangeCount = {
  readonly newServices: number
  readonly missingServices: number
}

function detectionKeyOf(catalogKey: string, usage: Usage | null): string {
  return `${catalogKey}:${usage ?? 'unknown'}`
}

function withoutDuplicates(evidence: readonly EvidenceReading[]): EvidenceReading[] {
  const evidenceByKey = new Map(
    evidence.map((item) => [JSON.stringify([item.kind, item.file, item.signal]), item]),
  )

  return [...evidenceByKey.values()]
}

async function readProjectLinks(transaction: Transaction, { projectId }: DetectionTarget) {
  return transaction.orm.public.ProjectService.where({ projectId })
    .orderBy([(link) => link.createdAt.asc(), (link) => link.id.asc()])
    .include('service')
    .include('evidence', (evidence) => evidence.select('repositoryId', 'kind'))
    .all()
}

type ProjectLinkRow = Awaited<ReturnType<typeof readProjectLinks>>[number]

function matchServiceLinks(
  links: readonly ProjectLinkRow[],
  catalogKey: string,
  readings: readonly ServiceReading[],
): LinkMatch<ServiceReading>[] {
  const serviceLinks = links
    .filter((link) => link.service.catalogKey === catalogKey)
    .map(({ id, detectionKey, detectedUsage, manualUsage }) => ({
      id,
      isManual: detectionKey === null,
      detectedUsage,
      manualUsage,
    }))

  return matchUsages(serviceLinks, readings)
}

async function specifyUsage(
  transaction: Transaction,
  { id, detectionKey, detectedUsage }: ProjectLinkRow,
  catalogKey: string,
  usage: Usage | null,
): Promise<void> {
  if (detectionKey === null || detectedUsage !== null || usage === null) return

  await transaction.orm.public.ProjectService.where({ id }).updateFirst({
    detectionKey: detectionKeyOf(catalogKey, usage),
    detectedUsage: usage,
  })
}

async function replaceEvidence(
  transaction: Transaction,
  projectServiceId: string,
  repositoryId: string,
  evidence: readonly EvidenceReading[],
  isCodePartial: boolean,
): Promise<void> {
  const previousEvidence = transaction.orm.public.Evidence.where({ projectServiceId, repositoryId })
  const keptEvidence = isCodePartial
    ? await previousEvidence.where((item) => item.file.isNotNull()).all()
    : []

  await previousEvidence.deleteAll()
  await transaction.orm.public.Evidence.createAll(
    withoutDuplicates([...keptEvidence, ...evidence]).map((item) => ({
      ...item,
      projectServiceId,
      repositoryId,
    })),
  )
}

function mayStillBeUsed(
  { evidence }: ProjectLinkRow,
  repositoryId: string,
  { isCodePartial, environments }: RepositoryReading,
): boolean {
  if (isCodePartial) return true

  const isDeploymentHidden = environments.some(({ isTruncated }) => isTruncated)

  return (
    isDeploymentHidden &&
    evidence.some((item) => item.repositoryId === repositoryId && item.kind === 'deployment')
  )
}

async function forgetEvidence(
  transaction: Transaction,
  link: ProjectLinkRow,
  repositoryId: string,
): Promise<boolean> {
  if (!link.evidence.some((item) => item.repositoryId === repositoryId)) return false

  const isProvenElsewhere = link.evidence.some((item) => item.repositoryId !== repositoryId)
  if (isProvenElsewhere || link.detectionKey === null) {
    await transaction.orm.public.Evidence.where({
      projectServiceId: link.id,
      repositoryId,
    }).deleteAll()
    return false
  }

  if (link.missingSince !== null) return false

  await transaction.orm.public.ProjectService.where({ id: link.id }).updateFirst({
    missingSince: new Date(),
  })

  return link.rejectedAt === null
}

export async function saveDetectedServices(
  transaction: Transaction,
  target: DetectionTarget,
  reading: RepositoryReading,
): Promise<ServiceChangeCount> {
  const { services, isCodePartial } = reading
  const links = await readProjectLinks(transaction, target)
  const linksById = new Map(links.map((link) => [link.id, link]))
  const evidenceByLink = new Map<string, EvidenceReading[]>()
  let newServices = 0

  function addEvidence(projectServiceId: string, evidence: readonly EvidenceReading[]): void {
    evidenceByLink.set(projectServiceId, [
      ...(evidenceByLink.get(projectServiceId) ?? []),
      ...evidence,
    ])
  }

  for (const catalogKey of new Set(services.map((service) => service.catalogKey))) {
    const readings = services.filter((service) => service.catalogKey === catalogKey)
    const matches = matchServiceLinks(links, catalogKey, readings)
    const { id: serviceId } = await findOrCreateCatalogService(transaction, catalogKey)

    for (const match of matches) {
      const { usage, evidence } = match.reading
      if (match.projectServiceIds.length === 0) {
        const { id } = await transaction.orm.public.ProjectService.create({
          projectId: target.projectId,
          serviceId,
          detectionKey: detectionKeyOf(catalogKey, usage),
          detectedUsage: usage,
        })
        addEvidence(id, evidence)
        newServices += 1
      }

      for (const id of match.projectServiceIds) {
        const link = linksById.get(id)
        if (link) await specifyUsage(transaction, link, catalogKey, usage)
        addEvidence(id, evidence)
      }
    }
  }

  for (const { projectServiceId, evidence } of await saveQuestions(transaction, target, reading)) {
    addEvidence(projectServiceId, evidence)
  }

  for (const [projectServiceId, evidence] of evidenceByLink) {
    await replaceEvidence(
      transaction,
      projectServiceId,
      target.repositoryId,
      evidence,
      isCodePartial,
    )
    await transaction.orm.public.ProjectService.where({ id: projectServiceId }).updateFirst({
      missingSince: null,
    })

    const link = linksById.get(projectServiceId)
    if (link && link.missingSince !== null && link.rejectedAt === null) newServices += 1
  }

  let missingServices = 0
  for (const link of links) {
    if (evidenceByLink.has(link.id) || mayStillBeUsed(link, target.repositoryId, reading)) continue

    if (await forgetEvidence(transaction, link, target.repositoryId)) missingServices += 1
  }

  return { newServices, missingServices }
}
