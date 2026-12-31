import { RefusalError } from '@src/domain/refusal'
import type { EvidenceReading, RepositoryReading } from '@src/domain/repositoryReading'
import { refuseSecrets } from '@src/domain/secrets'
import type { DatabaseSession, Transaction } from './client'
import { lockServices } from './lockTable'
import type { NewLinks } from './projectServices'
import { findOrCreateLink, findOrCreateService, lockProject } from './projectServices'

export type QuestionAnswer = Pick<NewLinks, 'serviceName' | 'usage' | 'environment'> & {
  readonly resource: string
}

export type DetectionTarget = {
  readonly projectId: string
  readonly repositoryId: string
}

export type AnsweredVariable = {
  readonly projectServiceId: string
  readonly evidence: readonly EvidenceReading[]
}

export function isAnswered(link: { readonly rejectedAt: Date | null } | null): boolean {
  return link !== null && link.rejectedAt === null
}

async function lockOpenQuestion(transaction: Transaction, id: string) {
  await lockServices(transaction)
  const question = await transaction.orm.public.VariableQuestion.where({ id })
    .include('projectService')
    .first()
  if (!question || isAnswered(question.projectService)) throw new RefusalError('not-found')

  return question
}

type OpenQuestion = Awaited<ReturnType<typeof lockOpenQuestion>>

async function saveDismissal(
  database: DatabaseSession,
  id: string,
  dismissedAt: Date | null,
): Promise<void> {
  await database.transaction(async (transaction) => {
    await lockOpenQuestion(transaction, id)
    await transaction.orm.public.VariableQuestion.where({ id }).updateFirst({ dismissedAt })
  })
}

export async function saveQuestions(
  transaction: Transaction,
  { projectId, repositoryId }: DetectionTarget,
  { unknownVariables, isCodePartial }: RepositoryReading,
): Promise<AnsweredVariable[]> {
  const questions = transaction.orm.public.VariableQuestion
  const knownQuestions = await questions.where({ projectId }).include('projectService').all()
  const variables = new Set(unknownVariables.map(({ signal }) => signal))
  const answers: AnsweredVariable[] = []

  for (const variable of variables) {
    const evidence = unknownVariables.filter(({ signal }) => signal === variable)
    const [source] = evidence
    if (!source) continue

    const { commit, file, line, url } = source
    const location = { repositoryId, commit, file, line, url }
    const question = knownQuestions.find((known) => known.variable === variable)
    if (question) await questions.where({ id: question.id }).updateFirst(location)
    else await questions.create({ projectId, variable, ...location })

    if (question && question.projectServiceId !== null) {
      answers.push({ projectServiceId: question.projectServiceId, evidence })
    }
  }

  if (isCodePartial) return answers

  for (const question of knownQuestions) {
    const isOpen = !isAnswered(question.projectService) && question.dismissedAt === null
    const isGone = question.repositoryId === repositoryId && !variables.has(question.variable)
    if (isOpen && isGone) await questions.where({ id: question.id }).deleteFirst()
  }

  return answers
}

async function saveAnswer(
  transaction: Transaction,
  { id, repositoryId, variable, commit, file, line, url }: OpenQuestion,
  projectServiceId: string,
): Promise<void> {
  const evidence = transaction.orm.public.Evidence
  await evidence
    .where({ projectServiceId, repositoryId, kind: 'variable', signal: variable, file })
    .deleteAll()
  await evidence.create({
    projectServiceId,
    repositoryId,
    kind: 'variable',
    signal: variable,
    commit,
    file,
    line,
    url,
  })

  await transaction.orm.public.ProjectService.where({ id: projectServiceId }).updateFirst({
    missingSince: null,
  })
  await transaction.orm.public.VariableQuestion.where({ id }).updateFirst({
    projectServiceId,
    dismissedAt: null,
  })
}

export async function answerQuestion(
  database: DatabaseSession,
  id: string,
  answer: QuestionAnswer,
): Promise<void> {
  const serviceName = answer.serviceName.trim()
  if (!serviceName) throw new RefusalError('name-missing')
  refuseSecrets(serviceName, answer.resource)

  await database.transaction(async (transaction) => {
    const question = await lockOpenQuestion(transaction, id)
    const { projectId } = question
    await lockProject(transaction, projectId)
    const service = await findOrCreateService(transaction, serviceName, answer.usage)

    const projectServiceId = await findOrCreateLink(transaction, {
      ...answer,
      projectId,
      serviceId: service.id,
    })

    await saveAnswer(transaction, question, projectServiceId)
  })
}

export async function attachQuestion(
  database: DatabaseSession,
  id: string,
  projectServiceId: string,
): Promise<void> {
  await database.transaction(async (transaction) => {
    const question = await lockOpenQuestion(transaction, id)
    const { projectId } = question
    await lockProject(transaction, projectId)

    const link = await transaction.orm.public.ProjectService.where({
      id: projectServiceId,
      projectId,
    }).first()
    if (!link || link.rejectedAt !== null) throw new RefusalError('not-found')

    await saveAnswer(transaction, question, projectServiceId)
  })
}

async function markUnproven(transaction: Transaction, projectServiceId: string): Promise<void> {
  const link = await transaction.orm.public.ProjectService.where({ id: projectServiceId })
    .include('evidence', (evidence) => evidence.select('id'))
    .first()
  if (!link || link.detectionKey === null || link.evidence.length > 0) return

  await transaction.orm.public.ProjectService.where({ id: projectServiceId }).updateFirst({
    missingSince: new Date(),
  })
}

export async function detachQuestion(database: DatabaseSession, id: string): Promise<void> {
  await database.transaction(async (transaction) => {
    await lockServices(transaction)
    const question = await transaction.orm.public.VariableQuestion.where({ id }).first()
    if (!question || question.projectServiceId === null) throw new RefusalError('not-found')

    const { projectServiceId, projectId, variable } = question
    await lockProject(transaction, projectId)
    await transaction.orm.public.Evidence.where({
      projectServiceId,
      kind: 'variable',
      signal: variable,
    }).deleteAll()
    await markUnproven(transaction, projectServiceId)
    await transaction.orm.public.VariableQuestion.where({ id }).updateFirst({
      projectServiceId: null,
    })
  })
}

export async function dismissQuestion(database: DatabaseSession, id: string): Promise<void> {
  await saveDismissal(database, id, new Date())
}

export async function reopenQuestion(database: DatabaseSession, id: string): Promise<void> {
  await saveDismissal(database, id, null)
}
