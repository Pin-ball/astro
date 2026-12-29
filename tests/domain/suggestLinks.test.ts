import type { Evidence, ProjectLink } from '@src/domain/project'
import { resolveField } from '@src/domain/resolveField'
import { suggestLinks } from '@src/domain/suggestLinks'
import type { Usage } from '@src/domain/usage'
import { expect, it } from 'vitest'

const SOURCE: Evidence = {
  id: 'source',
  repository: 'owner/app',
  commit: 'first',
  file: null,
  line: null,
  kind: 'repository',
  signal: 'owner/app',
  url: 'https://code.example/owner/app',
  questionId: null,
}

function linkFor(usage: Usage, evidence: Evidence[] = []): Pick<ProjectLink, 'usage' | 'evidence'> {
  return { usage: resolveField<Usage>(usage, null), evidence }
}

const HOSTING = linkFor('hosting')
const DATABASE = linkFor('database')

it('offers the services of the likely usage first', () => {
  expect(suggestLinks('DATABASE_URL', [HOSTING, DATABASE])).toEqual([DATABASE, HOSTING])
})

it('keeps the order of the project when the name gives no hint', () => {
  expect(suggestLinks('ACME_API_KEY', [HOSTING, DATABASE])).toEqual([HOSTING, DATABASE])
})

it('never offers the source repository of the project', () => {
  expect(suggestLinks('ACME_API_KEY', [linkFor('repository', [SOURCE]), HOSTING])).toEqual([
    HOSTING,
  ])
})
