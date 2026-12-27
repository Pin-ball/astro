import type { EnvReader, EnvSource } from '@src/lib/env'
import { toEnvReader } from '@src/lib/env'

export type AccessSettings = {
  readonly appUrl: string
  readonly secret: string
  readonly clientId: string
  readonly clientSecret: string
  readonly ownerId: string
}

export type AccessConfig =
  | { readonly state: 'ready'; readonly settings: AccessSettings }
  | { readonly state: 'unusable'; readonly variables: readonly string[] }

const LOOPBACK_HOSTS = ['127.0.0.1', 'localhost']
const MIN_SECRET_LENGTH = 32

function isLoopback(hostname: string): boolean {
  return LOOPBACK_HOSTS.includes(hostname) || hostname.endsWith('.localhost')
}

function isSafeOrigin(value: string): boolean {
  if (!URL.canParse(value)) return false

  const { protocol, hostname, origin } = new URL(value)
  const isProtected = protocol === 'https:' || isLoopback(hostname)
  return isProtected && origin === value
}

function invalidVariables(settings: AccessSettings): string[] {
  const checks = {
    ASTRO_URL: isSafeOrigin(settings.appUrl),
    AUTH_SECRET: settings.secret.length >= MIN_SECRET_LENGTH,
    AUTH_GITHUB_CLIENT_ID: settings.clientId !== '',
    AUTH_GITHUB_CLIENT_SECRET: settings.clientSecret !== '',
    AUTH_GITHUB_OWNER_ID: /^[1-9]\d*$/.test(settings.ownerId),
  }

  return Object.entries(checks).flatMap(([variable, isValid]) => (isValid ? [] : [variable]))
}

function readSettings(env: EnvReader): AccessSettings {
  return {
    appUrl: env.string('ASTRO_URL').optional(),
    secret: env.string('AUTH_SECRET').optional(),
    clientId: env.string('AUTH_GITHUB_CLIENT_ID').optional(),
    clientSecret: env.string('AUTH_GITHUB_CLIENT_SECRET').optional(),
    ownerId: env.string('AUTH_GITHUB_OWNER_ID').optional(),
  }
}

export function readAccessConfig(source: EnvSource): AccessConfig {
  const settings = readSettings(toEnvReader(source))
  const variables = invalidVariables(settings)

  return variables.length > 0 ? { state: 'unusable', variables } : { state: 'ready', settings }
}
