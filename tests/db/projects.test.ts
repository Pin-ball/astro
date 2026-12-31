import type { Transaction } from '@src/db/client'
import { createProject, readProjects, updateProject } from '@src/db/projects'
import type { EvidenceReading } from '@src/domain/repositoryReading'
import { describe, expect, it } from 'vitest'
import { createNamedProject } from './createNamedProject'
import { inRolledBackTransaction } from './inRolledBackTransaction'

const FAKE_TOKEN = 'ghp_A1b2C3d4E5f6G7h8I9j0'

async function attachRepository(transaction: Transaction, projectId: string): Promise<string> {
  const repository = await transaction.orm.public.Repository.create({
    platform: 'gitlab',
    externalId: '42',
    fullName: 'owner/astro',
    defaultBranch: 'main',
  })
  await transaction.orm.public.ProjectRepository.create({ projectId, repositoryId: repository.id })

  return repository.id
}

describe('readProjects', () => {
  it(
    'shows where a link was detected',
    inRolledBackTransaction(async (transaction) => {
      const projectId = await createNamedProject(transaction, 'astro')
      const repositoryId = await attachRepository(transaction, projectId)
      const service = await transaction.orm.public.Service.create({ catalogKey: 'brevo' })
      const link = await transaction.orm.public.ProjectService.create({
        projectId,
        serviceId: service.id,
        detectionKey: 'brevo:email',
      })
      const evidence: EvidenceReading = {
        commit: 'c07be11',
        file: '.env.example',
        line: 4,
        kind: 'variable',
        signal: 'BREVO_API_KEY',
        url: 'https://gitlab.example/owner/astro/-/blob/c07be11/.env.example#L4',
      }
      const row = { ...evidence, projectServiceId: link.id, repositoryId }
      await transaction.orm.public.Evidence.create({ ...row, line: 9, signal: 'BREVO_SENDER' })
      await transaction.orm.public.Evidence.create(row)

      const [project] = await readProjects(transaction)

      expect(project?.links).toMatchObject([
        {
          service: { name: 'Brevo', isManual: false },
          usage: { value: null },
          isManual: false,
          evidence: [
            { ...evidence, repository: 'owner/astro' },
            { line: 9, signal: 'BREVO_SENDER' },
          ],
        },
      ])
    }),
  )
})

describe('createProject', () => {
  it(
    'creates an active project with its address without protocol',
    inRolledBackTransaction(async (transaction) => {
      await createProject(transaction, {
        name: 'astro',
        description: '',
        address: 'https://astro.example/',
      })

      const [project] = await readProjects(transaction)

      expect(project).toMatchObject({
        name: 'astro',
        state: 'active',
        description: { value: null },
        address: { value: 'astro.example', isCorrected: false },
      })
    }),
  )

  it(
    'refuses a name taken in another case',
    inRolledBackTransaction(async (transaction) => {
      await createNamedProject(transaction, 'astro')

      const creation = createNamedProject(transaction, 'Astro')

      await expect(creation).rejects.toMatchObject({ refusal: 'name-taken' })
    }),
  )

  it.each([
    { name: FAKE_TOKEN, description: '', address: '' },
    { name: 'astro', description: `key ${FAKE_TOKEN}`, address: '' },
    { name: 'astro', description: '', address: `astro.example/${FAKE_TOKEN}` },
  ])('refuses a secret in %j', (values) =>
    inRolledBackTransaction(async (transaction) => {
      await expect(createProject(transaction, values)).rejects.toMatchObject({ refusal: 'secret' })
      expect(await readProjects(transaction)).toEqual([])
    })(),
  )
})

describe('updateProject', () => {
  it(
    'changes the look of a project, and forgets a kind equal to the detected one',
    inRolledBackTransaction(async (transaction) => {
      const id = await createNamedProject(transaction, 'astro')
      await transaction.orm.public.Project.where({ id }).updateFirst({ detectedKind: 'website' })

      await updateProject(transaction, id, { kind: 'webApp', color: 'pink' })
      const [corrected] = await readProjects(transaction)
      await updateProject(transaction, id, { kind: 'website' })
      const [restored] = await readProjects(transaction)

      expect(corrected).toMatchObject({
        kind: { value: 'webApp', detected: 'website', isCorrected: true },
        color: 'pink',
      })
      expect(restored).toMatchObject({
        kind: { value: 'website', isCorrected: false },
        color: 'pink',
      })
    }),
  )

  it(
    'keeps a correction when the detected value changes, then restores the detected value',
    inRolledBackTransaction(async (transaction) => {
      const id = await createNamedProject(transaction, 'astro')
      const project = transaction.orm.public.Project.where({ id })
      await project.updateFirst({ detectedDescription: 'First scan' })
      await updateProject(transaction, id, { description: 'Corrected' })
      await project.updateFirst({ detectedDescription: 'Second scan' })

      const [corrected] = await readProjects(transaction)
      await updateProject(transaction, id, { description: '' })
      const [restored] = await readProjects(transaction)

      expect(corrected?.description).toEqual({
        value: 'Corrected',
        detected: 'Second scan',
        isCorrected: true,
      })
      expect(restored?.description).toMatchObject({ value: 'Second scan', isCorrected: false })
    }),
  )

  it(
    'leaves the fields that were not submitted untouched',
    inRolledBackTransaction(async (transaction) => {
      const id = await createNamedProject(transaction, 'astro')
      await transaction.orm.public.Project.where({ id }).updateFirst({
        detectedDescription: 'Same text',
        manualDescription: 'Same text',
        detectedAddress: 'astro.example',
      })

      await updateProject(transaction, id, { state: 'paused' })

      expect(await transaction.orm.public.Project.where({ id }).first()).toMatchObject({
        name: 'astro',
        state: 'paused',
        manualDescription: 'Same text',
        manualAddress: null,
      })
    }),
  )

  it(
    'changes the case of a name and saves the address',
    inRolledBackTransaction(async (transaction) => {
      const id = await createNamedProject(transaction, 'astro')

      await updateProject(transaction, id, { name: 'Astro', address: 'https://astro.example' })

      expect(await readProjects(transaction)).toMatchObject([
        { name: 'Astro', address: { value: 'astro.example' } },
      ])
    }),
  )

  it(
    'locks the name of a project attached to a repository, not its other fields',
    inRolledBackTransaction(async (transaction) => {
      const id = await createNamedProject(transaction, 'astro')
      await attachRepository(transaction, id)

      const renaming = updateProject(transaction, id, { name: 'renamed' })
      await expect(renaming).rejects.toMatchObject({ refusal: 'name-locked' })

      await updateProject(transaction, id, { name: 'astro', state: 'archived' })
      expect(await readProjects(transaction)).toMatchObject([
        {
          name: 'astro',
          state: 'archived',
          repositories: [{ fullName: 'owner/astro', folder: '' }],
        },
      ])
    }),
  )

  it.each([
    { name: FAKE_TOKEN },
    { description: FAKE_TOKEN },
    { address: `astro.example/${FAKE_TOKEN}` },
  ])('refuses a secret in %j', (changes) =>
    inRolledBackTransaction(async (transaction) => {
      const id = await createNamedProject(transaction, 'astro')

      const update = updateProject(transaction, id, changes)

      await expect(update).rejects.toMatchObject({ refusal: 'secret' })
    })(),
  )

  it(
    'refuses an unknown project',
    inRolledBackTransaction(async (transaction) => {
      const update = updateProject(transaction, 'unknown', { state: 'active' })

      await expect(update).rejects.toMatchObject({ refusal: 'not-found' })
    }),
  )
})
