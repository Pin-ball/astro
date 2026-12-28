import type { Connector } from '@src/connectors/contract'
import type { DatabaseSession } from '@src/db/client'
import { saveTrackedRepositories } from '@src/db/repositories'
import { RefusalError } from '@src/domain/refusal'

export type RepositoryChoice = {
  readonly platform: string
  readonly externalIds: readonly string[]
}

export async function trackRepositories(
  database: DatabaseSession,
  connectors: readonly Connector[],
  choices: readonly RepositoryChoice[],
): Promise<void> {
  const choicesByPlatform = await Promise.all(
    choices.map(async ({ platform, externalIds }) => {
      const code = connectors.find(({ catalogKey }) => catalogKey === platform)?.code
      const offered = (await code?.listRepositories()) ?? []
      const chosen = offered.filter(({ externalId }) => externalIds.includes(externalId))
      if (chosen.length !== new Set(externalIds).size) throw new RefusalError('not-found')

      return chosen.map((repository) => ({ ...repository, platform }))
    }),
  )

  await saveTrackedRepositories(database, {
    platforms: choices.map(({ platform }) => platform),
    repositories: choicesByPlatform.flat(),
  })
}
