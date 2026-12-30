import { parseAllDocuments } from 'yaml'
import { z } from 'zod'
import type { LockedPackage, Lockfile } from './installedPackage'
import { isPublicTarball } from './isPublicTarball'
import { PEER_SETTINGS, withoutOptionalPeers } from './peerDependencies'

const DIRECT_VERSIONS = z.record(z.string(), z.object({ version: z.string() })).default({})
const VERSIONS = z.record(z.string(), z.string()).default({})

const PNPM_LOCKFILE = z.object({
  lockfileVersion: z.string().startsWith('9.'),
  importers: z.record(
    z.string(),
    z.object({
      dependencies: DIRECT_VERSIONS,
      devDependencies: DIRECT_VERSIONS,
      optionalDependencies: DIRECT_VERSIONS,
    }),
  ),
  packages: z
    .record(
      z.string(),
      z.object({
        resolution: z.object({ integrity: z.string().optional(), tarball: z.string().optional() }),
        peerDependenciesMeta: PEER_SETTINGS,
      }),
    )
    .default({}),
  snapshots: z
    .record(z.string(), z.object({ dependencies: VERSIONS, optionalDependencies: VERSIONS }))
    .default({}),
})

type DirectVersions = z.output<typeof DIRECT_VERSIONS>

function withoutPeers(key: string): string {
  return key.split('(', 1)[0] ?? key
}

export function readPnpmLockfile(content: string): Lockfile | undefined {
  const lockfile = parseAllDocuments(content).at(-1)
  if (!lockfile || lockfile.errors.length > 0) return undefined

  const parsed = PNPM_LOCKFILE.safeParse(lockfile.toJS())
  if (!parsed.success) return undefined

  const { importers, packages, snapshots } = parsed.data

  function findKey(name: string, version: string): string[] {
    return [`${name}@${version}`, version].filter((key) => key in snapshots).slice(0, 1)
  }

  function findDirectKeys(versions: DirectVersions): string[] {
    return Object.entries(versions).flatMap(([name, { version }]) => findKey(name, version))
  }

  const locked = Object.entries(snapshots).map(([key, snapshot]): [string, LockedPackage] => {
    const identity = withoutPeers(key)
    const separator = identity.indexOf('@', 1)
    const { resolution, peerDependenciesMeta = {} } = packages[identity] ?? {}
    const dependencies = withoutOptionalPeers(
      { ...snapshot.dependencies, ...snapshot.optionalDependencies },
      peerDependenciesMeta,
    )

    return [
      key,
      {
        name: identity.slice(0, separator),
        version: identity.slice(separator + 1),
        isPublic: resolution?.integrity !== undefined && isPublicTarball(resolution.tarball),
        dependencies: Object.entries(dependencies).flatMap(([name, version]) =>
          findKey(name, version),
        ),
      },
    ]
  })

  const projects = Object.values(importers)

  return {
    manager: 'pnpm',
    packages: new Map(locked),
    production: projects.flatMap(({ dependencies, optionalDependencies }) => [
      ...findDirectKeys(dependencies),
      ...findDirectKeys(optionalDependencies),
    ]),
    development: projects.flatMap(({ devDependencies }) => findDirectKeys(devDependencies)),
  }
}
