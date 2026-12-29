import type { Transaction } from '@src/db/client'
import { recordRejection } from '@src/db/links'
import type { QuestionAnswer } from '@src/db/questions'
import { answerQuestion, dismissQuestion, reopenQuestion } from '@src/db/questions'
import type { VariableQuestion } from '@src/domain/project'
import { describe, expect, it } from 'vitest'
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
    'come back when the associated service is removed from the project',
    inRolledBackTransaction(async (transaction) => {
      await trackAndScan(transaction, [repositoryWith('DATABASE_URL=')])
      await answerQuestion(transaction, (await onlyQuestion(transaction)).id, NEON)
      const [link] = await findNeonLinks(transaction)
      if (!link) throw new Error('Expected a link')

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
      const [link] = await findNeonLinks(transaction)
      if (!link) throw new Error('Expected a link')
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

      expect(missing).toMatchObject({ isMissing: true })
      expect(await findNeonLinks(transaction)).toMatchObject([
        { id: missing?.id, isMissing: false },
      ])
      await expect(answerQuestion(transaction, id, NEON)).rejects.toMatchObject({
        refusal: 'not-found',
      })
    }),
  )

  it(
    'stay out of scope after the variable came back, until restored',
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
    'cannot be put out of scope once answered',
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
