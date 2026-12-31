import type { Transaction } from '@src/db/client'
import { recordRejection } from '@src/db/projectServices'
import type { QuestionAnswer } from '@src/db/questions'
import {
  answerQuestion,
  attachQuestion,
  detachQuestion,
  dismissQuestion,
  reopenQuestion,
} from '@src/db/questions'
import type { ProjectLink, VariableQuestion } from '@src/domain/project'
import { describe, expect, it } from 'vitest'
import { createNamedProject } from '../db/createNamedProject'
import { inRolledBackTransaction } from '../db/inRolledBackTransaction'
import { fakeRepository } from './createFakePlatform'
import { onlyProject } from './onlyProject'
import { trackAndScan } from './trackAndScan'

const NEON: QuestionAnswer = {
  serviceName: 'Neon',
  usage: 'database',
  resource: '',
  environment: 'all',
}

function repositoryWith(template: string) {
  return fakeRepository({ files: { '.env.example': template } })
}

async function onlyQuestion(transaction: Transaction): Promise<VariableQuestion> {
  const { questions } = await onlyProject(transaction)
  const [question, ...others] = questions
  if (!question || others.length > 0) throw new Error('Expected exactly one question')

  return question
}

async function findNeonLinks(transaction: Transaction) {
  const { links } = await onlyProject(transaction)
  return links.filter(({ service }) => service.name === 'Neon')
}

async function onlyNeonLink(transaction: Transaction): Promise<ProjectLink> {
  const [link, ...others] = await findNeonLinks(transaction)
  if (!link || others.length > 0) throw new Error('Expected exactly one Neon link')

  return link
}

describe('questions about variables', () => {
  it(
    'ask about an unknown variable without adding a service, until it disappears',
    inRolledBackTransaction(async (transaction) => {
      const repository = repositoryWith('PORT=\nDATABASE_URL=')
      const rescan = await trackAndScan(transaction, [repository])
      const { links, questions } = await onlyProject(transaction)

      repository.files = {}
      await rescan()

      expect(links.map(({ service }) => service.name)).toEqual(['GitLab'])
      expect(questions).toMatchObject([
        {
          signal: 'DATABASE_URL',
          url: 'https://code.example/owner/app/first/.env.example#2',
          isDismissed: false,
        },
      ])
      expect((await onlyProject(transaction)).questions).toEqual([])
    }),
  )

  it(
    'keep the question when the reading is partial',
    inRolledBackTransaction(async (transaction) => {
      const repository = repositoryWith('DATABASE_URL=')
      const rescan = await trackAndScan(transaction, [repository])

      Object.assign(repository, { files: {}, isTruncated: true })
      await rescan()

      expect(await onlyQuestion(transaction)).toMatchObject({ signal: 'DATABASE_URL' })
    }),
  )

  it(
    'keep the answer, with a proof refreshed by the next scans',
    inRolledBackTransaction(async (transaction) => {
      const repository = repositoryWith('DATABASE_URL=')
      const rescan = await trackAndScan(transaction, [repository])
      await answerQuestion(transaction, (await onlyQuestion(transaction)).id, NEON)
      const [answered] = await findNeonLinks(transaction)

      repository.commit = 'second'
      await rescan()

      expect(answered).toMatchObject({ isManual: true, evidence: [{ commit: 'first' }] })
      expect(await findNeonLinks(transaction)).toMatchObject([
        { id: answered?.id, evidence: [{ signal: 'DATABASE_URL', commit: 'second' }] },
      ])
      expect((await onlyProject(transaction)).questions).toEqual([])
    }),
  )

  it(
    'complete the service already detected for the same usage',
    inRolledBackTransaction(async (transaction) => {
      await trackAndScan(transaction, [repositoryWith('NEON_API_KEY=\nDATABASE_URL=')])
      await answerQuestion(transaction, (await onlyQuestion(transaction)).id, {
        ...NEON,
        environment: 'production',
      })

      expect(await findNeonLinks(transaction)).toMatchObject([
        {
          isManual: false,
          environment: { value: 'production' },
          evidence: [{ signal: 'NEON_API_KEY' }, { signal: 'DATABASE_URL' }],
        },
      ])
    }),
  )

  it(
    'attach the variable to a service of the project without changing it',
    inRolledBackTransaction(async (transaction) => {
      await trackAndScan(transaction, [repositoryWith('NEON_API_KEY=\nDATABASE_URL=')])
      const link = await onlyNeonLink(transaction)

      await attachQuestion(transaction, (await onlyQuestion(transaction)).id, link.id)

      expect(await findNeonLinks(transaction)).toMatchObject([
        {
          id: link.id,
          usage: link.usage,
          evidence: [{ signal: 'NEON_API_KEY' }, { signal: 'DATABASE_URL' }],
        },
      ])
      expect((await onlyProject(transaction)).questions).toEqual([])
    }),
  )

  it(
    'come back when the variable is detached, even after the next scan',
    inRolledBackTransaction(async (transaction) => {
      const rescan = await trackAndScan(transaction, [
        repositoryWith('NEON_API_KEY=\nDATABASE_URL='),
      ])
      const link = await onlyNeonLink(transaction)
      const { id } = await onlyQuestion(transaction)
      await attachQuestion(transaction, id, link.id)
      const [attached] = await findNeonLinks(transaction)

      await detachQuestion(transaction, id)
      await rescan()

      expect(attached?.evidence).toMatchObject([
        { signal: 'NEON_API_KEY', questionId: null },
        { signal: 'DATABASE_URL', questionId: id },
      ])
      expect((await findNeonLinks(transaction)).map(({ evidence }) => evidence)).toMatchObject([
        [{ signal: 'NEON_API_KEY' }],
      ])
      expect(await onlyQuestion(transaction)).toMatchObject({ id, isDismissed: false })
    }),
  )

  it(
    'leave the service marked as missing when they were its last proof',
    inRolledBackTransaction(async (transaction) => {
      const repository = repositoryWith('NEON_API_KEY=\nDATABASE_URL=')
      const rescan = await trackAndScan(transaction, [repository])
      const link = await onlyNeonLink(transaction)
      const { id } = await onlyQuestion(transaction)
      await attachQuestion(transaction, id, link.id)
      repository.files = { '.env.example': 'DATABASE_URL=' }
      await rescan()

      await detachQuestion(transaction, id)

      expect(await onlyNeonLink(transaction)).toMatchObject({
        missingSince: expect.any(Date),
        evidence: [],
      })
    }),
  )

  it(
    'refuse a service of another project',
    inRolledBackTransaction(async (transaction) => {
      await trackAndScan(transaction, [repositoryWith('DATABASE_URL=')])
      const { id } = await onlyQuestion(transaction)
      const projectId = await createNamedProject(transaction, 'other')
      const service = await transaction.orm.public.Service.create({ catalogKey: 'neon' })
      const link = await transaction.orm.public.ProjectService.create({
        projectId,
        serviceId: service.id,
        manualUsage: 'database',
      })

      await expect(attachQuestion(transaction, id, link.id)).rejects.toMatchObject({
        refusal: 'not-found',
      })
    }),
  )

  it(
    'refuse a service removed from the project',
    inRolledBackTransaction(async (transaction) => {
      await trackAndScan(transaction, [repositoryWith('NEON_API_KEY=\nDATABASE_URL=')])
      const link = await onlyNeonLink(transaction)
      await recordRejection(transaction, link.id)

      await expect(
        attachQuestion(transaction, (await onlyQuestion(transaction)).id, link.id),
      ).rejects.toMatchObject({ refusal: 'not-found' })
    }),
  )

  it(
    'come back when the associated service is removed from the project',
    inRolledBackTransaction(async (transaction) => {
      await trackAndScan(transaction, [repositoryWith('DATABASE_URL=')])
      await answerQuestion(transaction, (await onlyQuestion(transaction)).id, NEON)
      const link = await onlyNeonLink(transaction)

      await recordRejection(transaction, link.id)

      expect(await onlyQuestion(transaction)).toMatchObject({ signal: 'DATABASE_URL' })
    }),
  )

  it(
    'disappear with the variable, even after the associated service was removed',
    inRolledBackTransaction(async (transaction) => {
      const repository = repositoryWith('DATABASE_URL=')
      const rescan = await trackAndScan(transaction, [repository])
      await answerQuestion(transaction, (await onlyQuestion(transaction)).id, NEON)
      const link = await onlyNeonLink(transaction)
      await recordRejection(transaction, link.id)

      repository.files = {}
      await rescan()

      expect((await onlyProject(transaction)).questions).toEqual([])
    }),
  )

  it(
    'find again the service they are answered with, only once',
    inRolledBackTransaction(async (transaction) => {
      const repository = repositoryWith('NEON_API_KEY=\nDATABASE_URL=')
      const rescan = await trackAndScan(transaction, [repository])
      repository.files = { '.env.example': 'DATABASE_URL=' }
      await rescan()
      const [missing] = await findNeonLinks(transaction)
      const { id } = await onlyQuestion(transaction)

      await answerQuestion(transaction, id, NEON)

      expect(missing).toMatchObject({ missingSince: expect.any(Date) })
      expect(await findNeonLinks(transaction)).toMatchObject([
        { id: missing?.id, missingSince: null },
      ])
      await expect(answerQuestion(transaction, id, NEON)).rejects.toMatchObject({
        refusal: 'not-found',
      })
    }),
  )

  it(
    'stay ignored after the variable came back, until restored',
    inRolledBackTransaction(async (transaction) => {
      const repository = repositoryWith('DATABASE_URL=')
      const rescan = await trackAndScan(transaction, [repository])
      await dismissQuestion(transaction, (await onlyQuestion(transaction)).id)

      repository.files = {}
      await rescan()
      repository.files = { '.env.example': 'DATABASE_URL=' }
      await rescan()

      const { id, isDismissed } = await onlyQuestion(transaction)
      await reopenQuestion(transaction, id)

      expect(isDismissed).toBe(true)
      expect(await onlyQuestion(transaction)).toMatchObject({ id, isDismissed: false })
    }),
  )

  it(
    'cannot be ignored once answered',
    inRolledBackTransaction(async (transaction) => {
      await trackAndScan(transaction, [repositoryWith('DATABASE_URL=')])
      const { id } = await onlyQuestion(transaction)
      await answerQuestion(transaction, id, NEON)

      await expect(dismissQuestion(transaction, id)).rejects.toMatchObject({ refusal: 'not-found' })
    }),
  )

  it(
    'refuse an answer that holds a secret or names no service',
    inRolledBackTransaction(async (transaction) => {
      await trackAndScan(transaction, [repositoryWith('DATABASE_URL=')])
      const { id } = await onlyQuestion(transaction)

      await expect(
        answerQuestion(transaction, id, { ...NEON, resource: 'napi_A1b2C3d4E5f6G7h8' }),
      ).rejects.toMatchObject({ refusal: 'secret' })
      await expect(
        answerQuestion(transaction, id, { ...NEON, serviceName: ' ' }),
      ).rejects.toMatchObject({ refusal: 'name-missing' })
    }),
  )
})
