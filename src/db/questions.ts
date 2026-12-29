import { RefusalError } from '@src/domain/refusal'
import type { EvidenceReading, RepositoryReading } from '@src/domain/repositoryReading'
import { refuseSecrets } from '@src/domain/secrets'
import type { DatabaseSession, Transaction } from './client'
import type { NewLinks } from './links'
import { findOrCreateLink, findOrCreateService, lockProject } from './links'
import { lockServices } from './lockTable'

export type QuestionAnswer = Pick<NewLinks, 'serviceName' | 'usage' | 'environment'> & {
  readonly resource: string
}

export type DetectionTarget = {
  readonly projectId: string
  readonly repositoryId: string
}

export type AnsweredVariable = {
  readonly linkId: string
  readonly evidence: readonly EvidenceReading[]
}

export function isAnswered(link: { readonly rejectedAt: Date | null } | null): boolean {
  return link !== null && link.rejectedAt === null
}

async function lockOpenQuestion(transaction: Transaction, id: string) {
  await lockServices(transaction)
  const question = await transaction.orm.public.VariableQuestion.where({ id })
    .include('link')
    .first()
  if (!question || isAnswered(question.link)) throw new RefusalError('not-found')

  return question
}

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
  const knownQuestions = await questions.where({ projectId }).include('link').all()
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

    if (question && question.linkId !== null) answers.push({ linkId: question.linkId, evidence })
  }

  if (isCodePartial) return answers

  for (const question of knownQuestions) {
    const isOpen = !isAnswered(question.link) && question.dismissedAt === null
    const isGone = question.repositoryId === repositoryId && !variables.has(question.variable)
    if (isOpen && isGone) await questions.where({ id: question.id }).deleteFirst()
  }

  return answers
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
    const { projectId, repositoryId, variable, commit, file, line, url } = await lockOpenQuestion(
      transaction,
      id,
    )
    await lockProject(transaction, projectId)
    const service = await findOrCreateService(transaction, serviceName, answer.usage)

    const linkId = await findOrCreateLink(transaction, {
      ...answer,
      projectId,
      serviceId: service.id,
    })

    const evidence = transaction.orm.public.Evidence
    await evidence
      .where({ linkId, repositoryId, kind: 'variable', signal: variable, file })
      .deleteAll()
    await evidence.create({
      linkId,
      repositoryId,
      kind: 'variable',
      signal: variable,
      commit,
      file,
      line,
      url,
    })

    await transaction.orm.public.Link.where({ id: linkId }).updateFirst({ missingSince: null })
    await transaction.orm.public.VariableQuestion.where({ id }).updateFirst({
      linkId,
      dismissedAt: null,
    })
  })
}

export async function dismissQuestion(database: DatabaseSession, id: string): Promise<void> {
  await saveDismissal(database, id, new Date())
}

export async function reopenQuestion(database: DatabaseSession, id: string): Promise<void> {
  await saveDismissal(database, id, null)
}
