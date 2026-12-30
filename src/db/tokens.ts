import type { TokenExpiry } from '@src/domain/attention'
import type { DatabaseSession } from './client'

export async function saveTokenExpiry(
  database: DatabaseSession,
  platform: string,
  expiresAt: Date | null,
): Promise<void> {
  const tokens = database.orm.public.PlatformToken
  if (!expiresAt) {
    await tokens.where({ platform }).deleteAll()
    return
  }

  await tokens.upsert({ create: { platform, expiresAt }, update: { expiresAt } })
}

export async function readTokenExpiries(
  database: DatabaseSession,
  platforms: readonly { readonly catalogKey: string }[],
): Promise<TokenExpiry[]> {
  const catalogKeys = new Set(platforms.map(({ catalogKey }) => catalogKey))
  const expiries = await database.orm.public.PlatformToken.orderBy((token) => token.platform.asc())
    .select('platform', 'expiresAt')
    .all()

  return expiries.filter(({ platform }) => catalogKeys.has(platform))
}
