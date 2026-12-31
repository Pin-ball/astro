import type { Project } from '@src/domain/project'
import { parseProjectAddress } from '@src/domain/projectAddress'
import type { ProjectColor, ProjectKind } from '@src/domain/projectLook'
import { chooseProjectColor } from '@src/domain/projectLook'
import { projectNameRefusal } from '@src/domain/projectName'
import { resolveProjectService } from '@src/domain/projectService'
import type { ProjectState } from '@src/domain/projectState'
import { RefusalError } from '@src/domain/refusal'
import { manualText, manualValue, newManualText, resolveField } from '@src/domain/resolveField'
import { refuseSecrets } from '@src/domain/secrets'
import { describeService } from '@src/domain/service'
import type { DatabaseSession, Transaction } from './client'
import { describeDeployedRepository } from './deployments'
import { describeHealth } from './health'
import { lockProjects } from './lockTable'
import { isAnswered } from './questions'
import { describeRepositorySecurity } from './security'

export type NewProject = {
  readonly name: string
  readonly description: string
  readonly address: string
}

export type ProjectChanges = Partial<
  NewProject & {
    readonly state: ProjectState
    readonly kind: ProjectKind
    readonly color: ProjectColor
  }
>

async function refuseUnavailableName(
  transaction: Transaction,
  name: string,
  projectId?: string,
): Promise<void> {
  const projects = await transaction.orm.public.Project.select('id', 'name').all()
  const otherNames = projects
    .filter((project) => project.id !== projectId)
    .map((project) => project.name)

  const refusal = projectNameRefusal(name, otherNames)
  if (refusal) throw new RefusalError(refusal)
}

export async function readProjects(database: DatabaseSession): Promise<Project[]> {
  const projects = await database.orm.public.Project.include('services', (services) =>
    services
      .orderBy([(link) => link.createdAt.asc(), (link) => link.id.asc()])
      .include('service')
      .include('resource')
      .include('evidence', (evidence) =>
        evidence
          .orderBy([(item) => item.file.asc(), (item) => item.line.asc(), (item) => item.id.asc()])
          .include('repository'),
      ),
  )
    .include('repositories', (repositories) =>
      repositories.include('repository', (repository) =>
        repository
          .include('deployments')
          .include('vulnerabilities')
          .include('supportEnds')
          .include('flaggedFiles', (files) => files.orderBy((file) => file.path.asc()))
          .include('failedWorkflows', (workflows) =>
            workflows.orderBy((workflow) => workflow.name.asc()),
          )
          .include('unreleasedCommits', (commits) =>
            commits.orderBy([(commit) => commit.committedAt.desc(), (commit) => commit.id.asc()]),
          ),
      ),
    )
    .include('questions', (questions) =>
      questions.orderBy((question) => question.variable.asc()).include('projectService'),
    )
    .orderBy((project) => project.name.asc())
    .all()

  return projects.map((project) => ({
    id: project.id,
    name: project.name,
    state: project.state,
    kind: resolveField(project.detectedKind, project.manualKind),
    color: project.color,
    description: resolveField(project.detectedDescription, project.manualDescription),
    address: resolveField(project.detectedAddress, project.manualAddress),
    repositories: project.repositories
      .flatMap(({ repository, folder }) =>
        repository
          ? [
              {
                id: repository.id,
                fullName: repository.fullName,
                folder,
                isTracked: repository.isTracked,
                ...describeDeployedRepository(repository),
                ...describeHealth(repository),
                security: describeRepositorySecurity(repository),
              },
            ]
          : [],
      )
      .toSorted(
        (first, second) =>
          first.fullName.localeCompare(second.fullName) ||
          first.folder.localeCompare(second.folder),
      ),
    links: project.services.map((link) => ({
      ...resolveProjectService(link),
      service: { id: link.service.id, ...describeService(link.service) },
      evidence: link.evidence.map(({ id, repository, commit, file, line, kind, signal, url }) => ({
        id,
        repository: repository.fullName,
        commit,
        file,
        line,
        kind,
        signal,
        url,
        questionId:
          project.questions.find(
            ({ projectServiceId, variable }) =>
              kind === 'variable' && projectServiceId === link.id && variable === signal,
          )?.id ?? null,
      })),
    })),
    questions: project.questions
      .filter(({ projectService }) => !isAnswered(projectService))
      .map(({ id, variable, file, line, url, dismissedAt }) => ({
        id,
        kind: 'variable',
        signal: variable,
        file,
        line,
        url,
        isDismissed: dismissedAt !== null,
      })),
  }))
}

export async function createProject(
  database: DatabaseSession,
  values: NewProject,
): Promise<string> {
  const name = values.name.trim()
  refuseSecrets(...Object.values(values))
  const address = parseProjectAddress(values.address)

  return database.transaction(async (transaction) => {
    await lockProjects(transaction)
    await refuseUnavailableName(transaction, name)

    const usedColors = await transaction.orm.public.Project.select('color').all()
    const project = await transaction.orm.public.Project.create({
      name,
      color: chooseProjectColor(usedColors.map(({ color }) => color)),
      manualDescription: newManualText(values.description),
      manualAddress: newManualText(address),
    })

    return project.id
  })
}

export async function updateProject(
  database: DatabaseSession,
  id: string,
  changes: ProjectChanges,
): Promise<void> {
  refuseSecrets(...Object.values(changes))
  const address = changes.address === undefined ? undefined : parseProjectAddress(changes.address)

  await database.transaction(async (transaction) => {
    await lockProjects(transaction)
    const project = await transaction.orm.public.Project.where({ id })
      .include('repositories', (repositories) => repositories.count())
      .first()
    if (!project) throw new RefusalError('not-found')

    const name = changes.name?.trim() ?? project.name
    if (name !== project.name) {
      if (project.repositories > 0) throw new RefusalError('name-locked')
      await refuseUnavailableName(transaction, name, id)
    }

    await transaction.orm.public.Project.where({ id }).updateFirst({
      name,
      state: changes.state ?? project.state,
      color: changes.color ?? project.color,
      manualKind: manualValue(
        { detected: project.detectedKind, manual: project.manualKind },
        changes.kind,
      ),
      manualDescription: manualText(
        { detected: project.detectedDescription, manual: project.manualDescription },
        changes.description,
      ),
      manualAddress: manualText(
        { detected: project.detectedAddress, manual: project.manualAddress },
        address,
      ),
    })
  })
}
