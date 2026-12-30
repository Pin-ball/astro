import { detectedAddress, detectedText } from '@src/domain/detectedText'
import { chooseProjectColor } from '@src/domain/projectLook'
import { projectNameRefusal, projectNamesFor } from '@src/domain/projectName'
import { RefusalError } from '@src/domain/refusal'
import type { TrackedRepository } from '@src/domain/repositoryOffer'
import type { RepositoryDescription, RepositoryReading } from '@src/domain/repositoryReading'
import { isSameText } from '@src/lib/isSameText'
import type { DatabaseSession, Transaction } from './client'
import { lockProjects } from './lockTable'

export type ChosenRepository = RepositoryDescription & { readonly platform: string }

export type TrackedChoice = {
  readonly platforms: readonly string[]
  readonly repositories: readonly ChosenRepository[]
}

type NamedRepository = Pick<ChosenRepository, 'platform' | 'fullName'>

function findFreeName(repository: NamedRepository, takenNames: readonly string[]): string {
  const names = projectNamesFor(repository.platform, repository.fullName)
  const name = names.find((candidate) => !projectNameRefusal(candidate, takenNames))
  if (name === undefined) throw new RefusalError('name-taken')

  return name
}

async function findOrCreateProject(
  transaction: Transaction,
  repository: ChosenRepository,
): Promise<string> {
  const projects = await transaction.orm.public.Project.include('repositories').all()
  const [shortName = ''] = projectNamesFor(repository.platform, repository.fullName)
  const manualProject = projects.find(
    ({ name, repositories }) => repositories.length === 0 && isSameText(name, shortName),
  )
  if (manualProject) return manualProject.id

  const takenNames = projects.map(({ name }) => name)
  const project = await transaction.orm.public.Project.create({
    name: findFreeName(repository, takenNames),
    color: chooseProjectColor(projects.map(({ color }) => color)),
  })

  return project.id
}

async function trackRepository(
  transaction: Transaction,
  repository: ChosenRepository,
): Promise<void> {
  const { platform, externalId, fullName, defaultBranch } = repository
  const repositories = transaction.orm.public.Repository
  const knownRepository = await repositories.where({ platform, externalId }).first()
  if (knownRepository) {
    await repositories.where({ id: knownRepository.id }).updateFirst({ isTracked: true })
    return
  }

  const { id } = await repositories.create({ platform, externalId, fullName, defaultBranch })
  const projectId = await findOrCreateProject(transaction, repository)
  await transaction.orm.public.ProjectRepository.create({ projectId, repositoryId: id })
  await transaction.orm.public.Project.where({ id: projectId }).updateFirst({
    detectedDescription: detectedText(repository.description),
    detectedAddress: detectedAddress(repository.address),
  })
}

export async function readTrackedRepositories(
  database: DatabaseSession,
): Promise<TrackedRepository[]> {
  const repositories = await database.orm.public.Repository.where({ isTracked: true })
    .orderBy((repository) => repository.fullName.asc())
    .select('id', 'platform', 'externalId', 'fullName', 'analyzedCommit', 'areWorkflowsRead')
    .all()

  return repositories.map(({ analyzedCommit, areWorkflowsRead, ...repository }) => ({
    ...repository,
    isCiUnread: analyzedCommit !== null && !areWorkflowsRead,
  }))
}

export async function saveTrackedRepositories(
  database: DatabaseSession,
  { platforms, repositories }: TrackedChoice,
): Promise<void> {
  await database.transaction(async (transaction) => {
    await lockProjects(transaction)
    for (const platform of platforms) {
      await transaction.orm.public.Repository.where({ platform }).updateAll({ isTracked: false })
    }
    for (const repository of repositories) await trackRepository(transaction, repository)

    const trackedRepository = await transaction.orm.public.Repository.where({
      isTracked: true,
    }).first()
    if (!trackedRepository) throw new RefusalError('repository-missing')
  })
}

export async function saveDescription(
  transaction: Transaction,
  repositoryId: string,
  { fullName, defaultBranch, description, address, kind, isCodePartial }: RepositoryReading,
): Promise<void> {
  const repositories = transaction.orm.public.Repository.where({ id: repositoryId })
  const previous = await repositories.firstOrThrow()

  await repositories.updateFirst({ fullName, defaultBranch })

  const projects = await transaction.orm.public.Project.include('repositories').all()
  const describedProjects = projects.filter(
    (project) =>
      project.repositories.length === 1 && project.repositories[0]?.repositoryId === repositoryId,
  )

  for (const { id, name, detectedKind } of describedProjects) {
    const isNamedAfterRepository = projectNamesFor(previous.platform, previous.fullName).some(
      (repositoryName) => isSameText(repositoryName, name),
    )
    const otherNames = projects.filter((other) => other.id !== id).map((other) => other.name)
    const isRenamed = isNamedAfterRepository && previous.fullName !== fullName

    await transaction.orm.public.Project.where({ id }).updateFirst({
      name: isRenamed ? findFreeName({ platform: previous.platform, fullName }, otherNames) : name,
      detectedDescription: detectedText(description),
      detectedAddress: detectedAddress(address),
      detectedKind: isCodePartial ? (kind ?? detectedKind) : kind,
    })
  }
}
