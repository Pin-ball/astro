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

export type LinkChangeCount = {
  readonly newLinks: number
  readonly missingLinks: number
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
  return transaction.orm.public.Link.where({ projectId })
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

  await transaction.orm.public.Link.where({ id }).updateFirst({
    detectionKey: detectionKeyOf(catalogKey, usage),
    detectedUsage: usage,
  })
}

async function replaceEvidence(
  transaction: Transaction,
  linkId: string,
  repositoryId: string,
  evidence: readonly EvidenceReading[],
  isCodePartial: boolean,
): Promise<void> {
  const previousEvidence = transaction.orm.public.Evidence.where({ linkId, repositoryId })
  const keptEvidence = isCodePartial
    ? await previousEvidence.where((item) => item.file.isNotNull()).all()
    : []

  await previousEvidence.deleteAll()
  await transaction.orm.public.Evidence.createAll(
    withoutDuplicates([...keptEvidence, ...evidence]).map((item) => ({
      ...item,
      linkId,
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
    await transaction.orm.public.Evidence.where({ linkId: link.id, repositoryId }).deleteAll()
    return false
  }

  if (link.missingSince !== null) return false

  await transaction.orm.public.Link.where({ id: link.id }).updateFirst({ missingSince: new Date() })

  return link.rejectedAt === null
}

export async function saveDetectedLinks(
  transaction: Transaction,
  target: DetectionTarget,
  reading: RepositoryReading,
): Promise<LinkChangeCount> {
  const { services, isCodePartial } = reading
  const links = await readProjectLinks(transaction, target)
  const linksById = new Map(links.map((link) => [link.id, link]))
  const evidenceByLink = new Map<string, EvidenceReading[]>()
  let newLinks = 0

  function addEvidence(linkId: string, evidence: readonly EvidenceReading[]): void {
    evidenceByLink.set(linkId, [...(evidenceByLink.get(linkId) ?? []), ...evidence])
  }

  for (const catalogKey of new Set(services.map((service) => service.catalogKey))) {
    const readings = services.filter((service) => service.catalogKey === catalogKey)
    const matches = matchServiceLinks(links, catalogKey, readings)
    const { id: serviceId } = await findOrCreateCatalogService(transaction, catalogKey)

    for (const match of matches) {
      const { usage, evidence } = match.reading
      if (match.linkIds.length === 0) {
        const { id } = await transaction.orm.public.Link.create({
          projectId: target.projectId,
          serviceId,
          detectionKey: detectionKeyOf(catalogKey, usage),
          detectedUsage: usage,
        })
        addEvidence(id, evidence)
        newLinks += 1
      }

      for (const id of match.linkIds) {
        const link = linksById.get(id)
        if (link) await specifyUsage(transaction, link, catalogKey, usage)
        addEvidence(id, evidence)
      }
    }
  }

  for (const { linkId, evidence } of await saveQuestions(transaction, target, reading)) {
    addEvidence(linkId, evidence)
  }

  for (const [linkId, evidence] of evidenceByLink) {
    await replaceEvidence(transaction, linkId, target.repositoryId, evidence, isCodePartial)
    await transaction.orm.public.Link.where({ id: linkId }).updateFirst({ missingSince: null })

    const link = linksById.get(linkId)
    if (link && link.missingSince !== null && link.rejectedAt === null) newLinks += 1
  }

  let missingLinks = 0
  for (const link of links) {
    if (evidenceByLink.has(link.id) || mayStillBeUsed(link, target.repositoryId, reading)) continue

    if (await forgetEvidence(transaction, link, target.repositoryId)) missingLinks += 1
  }

  return { newLinks, missingLinks }
}
