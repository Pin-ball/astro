import { fileName } from '@src/domain/fileName'
import { parse } from 'yaml'
import { z } from 'zod'
import { isPublicTarball } from './isPublicTarball'

type Registry = readonly [scope: string, address: string]

const WORKSPACE = z
  .object({
    registry: z.unknown().optional(),
    registries: z.record(z.string(), z.unknown()).optional().catch(undefined),
  })
  .nullable()

const NPM_SETTINGS = '.npmrc'
const PNPM_SETTINGS = 'pnpm-workspace.yaml'
const EVERY_SCOPE = 'default'
const UNKNOWN_REGISTRY: Registry = [EVERY_SCOPE, '']
const REGISTRY_LINE = /^[ \t]*(?:(@[^:\s]+):)?registry[ \t]*=[ \t]*["']?([^\s"']+)/gm

function readNpmRegistries(content: string): Registry[] {
  return [...content.matchAll(REGISTRY_LINE)].map(([, scope = EVERY_SCOPE, address = '']) => [
    scope,
    address,
  ])
}

function readPnpmRegistries(content: string): Registry[] {
  try {
    const { registry, registries = {} } = WORKSPACE.parse(parse(content)) ?? {}

    return Object.entries({ [EVERY_SCOPE]: registry, ...registries }).flatMap(
      ([scope, address]): Registry[] => (typeof address === 'string' ? [[scope, address]] : []),
    )
  } catch {
    return [UNKNOWN_REGISTRY]
  }
}

export function isRegistryFile(path: string): boolean {
  return [NPM_SETTINGS, PNPM_SETTINGS].includes(fileName(path))
}

export function readPrivateScopes(files: readonly (readonly [string, string])[]): Set<string> {
  const registries = files
    .filter(([path]) => isRegistryFile(path))
    .flatMap(([path, content]) =>
      fileName(path) === NPM_SETTINGS ? readNpmRegistries(content) : readPnpmRegistries(content),
    )

  return new Set(
    registries
      .filter(([, address]) => !isPublicTarball(`${address.replace(/\/$/, '')}/`))
      .map(([scope]) => scope),
  )
}

export function isInPrivateScope(name: string, privateScopes: ReadonlySet<string>): boolean {
  return privateScopes.has(EVERY_SCOPE) || privateScopes.has(name.split('/', 1)[0] ?? name)
}
