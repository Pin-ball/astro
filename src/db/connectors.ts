import type { TokenExpiry } from '@src/domain/attention'
import type { DatabaseSession } from './client'
import { lockScans } from './lockTable'

export type ConnectorSwitch = {
  readonly platform: string
  readonly isDisabled: boolean
}

export async function saveTokenExpiry(
  database: DatabaseSession,
  platform: string,
  tokenExpiresAt: Date | null,
): Promise<void> {
  await database.orm.public.Connector.upsert({
    create: { platform, tokenExpiresAt },
    update: { tokenExpiresAt },
  })
}

export async function readTokenExpiries(
  database: DatabaseSession,
  platforms: readonly { readonly catalogKey: string }[],
): Promise<TokenExpiry[]> {
  const catalogKeys = new Set(platforms.map(({ catalogKey }) => catalogKey))
  const connectors = await database.orm.public.Connector.orderBy((row) => row.platform.asc()).all()

  return connectors.flatMap(({ platform, tokenExpiresAt }) =>
    tokenExpiresAt && catalogKeys.has(platform) ? [{ platform, expiresAt: tokenExpiresAt }] : [],
  )
}

export async function readDisabledPlatforms(database: DatabaseSession): Promise<Set<string>> {
  const connectors = await database.orm.public.Connector.where({ isDisabled: true }).all()

  return new Set(connectors.map(({ platform }) => platform))
}

export async function switchConnector(
  database: DatabaseSession,
  { platform, isDisabled }: ConnectorSwitch,
): Promise<void> {
  await database.transaction(async (transaction) => {
    await lockScans(transaction)
    await transaction.orm.public.Connector.upsert({
      create: { platform, isDisabled },
      update: { isDisabled },
    })
    if (isDisabled) {
      await transaction.orm.public.Resource.where({ platform }).updateAll({ readAt: null })
    }
  })
}
