import type { EnvReader, EnvSource } from '@src/lib/env'
import { toEnvReader } from '@src/lib/env'

export type OvhCredentials = {
  readonly applicationKey: string
  readonly applicationSecret: string
  readonly consumerKey: string
}

export type NamedKey = {
  readonly name: string | null
  readonly secretKey: string
}

export type ConnectorTokens = {
  readonly github?: string
  readonly gitlab?: string
  readonly supabase?: string
  readonly neon?: string
  readonly clerk?: readonly NamedKey[]
  readonly vercel?: string
  readonly brevo?: string
  readonly ovh?: OvhCredentials
}

export type Config = {
  readonly databaseUrl: string | undefined
  readonly tokens: ConnectorTokens
}

const POSTGRES_PROTOCOLS = ['postgres:', 'postgresql:']

function readDatabaseUrl(env: EnvReader): string | undefined {
  const databaseUrl = env.string('DATABASE_URL').optional()
  if (!databaseUrl) return undefined

  const protocol = URL.canParse(databaseUrl) ? new URL(databaseUrl).protocol : ''
  if (!POSTGRES_PROTOCOLS.includes(protocol)) {
    throw new Error('DATABASE_URL must be a postgresql:// URL')
  }
  return databaseUrl
}

function readOvhCredentials(env: EnvReader): OvhCredentials | undefined {
  const applicationKey = env.string('OVH_APPLICATION_KEY').required()
  const applicationSecret = env.string('OVH_APPLICATION_SECRET').required()
  const consumerKey = env.string('OVH_CONSUMER_KEY').required()
  if (env.missing().length > 0) return undefined

  return { applicationKey, applicationSecret, consumerKey }
}

function readNamedKeys(list: string): NamedKey[] {
  return list
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '')
    .map((entry) => {
      const separator = entry.indexOf(':')
      const name = entry.slice(0, Math.max(separator, 0)).trim()
      const isReversed = name.startsWith('sk_')

      return {
        name: isReversed ? null : name || null,
        secretKey: entry.slice(separator + 1).trim(),
      }
    })
}

function readTokens(source: EnvSource): ConnectorTokens {
  const env = toEnvReader(source)
  const github = env.string('GITHUB_TOKEN').optional()
  const gitlab = env.string('GITLAB_TOKEN').optional()
  const supabase = env.string('SUPABASE_ACCESS_TOKEN').optional()
  const neon = env.string('NEON_API_KEY').optional()
  const clerk = readNamedKeys(env.string('CLERK_SECRET_KEYS').optional())
  const vercel = env.string('VERCEL_TOKEN').optional()
  const brevo = env.string('BREVO_API_KEY').optional()
  const ovh = readOvhCredentials(env)

  return {
    ...(github && { github }),
    ...(gitlab && { gitlab }),
    ...(supabase && { supabase }),
    ...(neon && { neon }),
    ...(clerk.length > 0 && { clerk }),
    ...(vercel && { vercel }),
    ...(brevo && { brevo }),
    ...(ovh && { ovh }),
  }
}

export function readConfig(source: EnvSource): Config {
  return {
    databaseUrl: readDatabaseUrl(toEnvReader(source)),
    tokens: readTokens(source),
  }
}
