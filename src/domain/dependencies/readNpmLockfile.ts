import { z } from 'zod'
import type { LockedPackage, Lockfile } from './installedPackage'
import { isPublicTarball } from './isPublicTarball'
import { PEER_SETTINGS, withoutOptionalPeers } from './peerDependencies'

const NAMES = z.record(z.string(), z.unknown()).default({})

const PACKAGE = z.object({
  name: z.string().optional(),
  version: z.string().optional(),
  resolved: z.string().optional(),
  link: z.boolean().default(false),
  dependencies: NAMES,
  devDependencies: NAMES,
  optionalDependencies: NAMES,
  peerDependencies: NAMES,
  peerDependenciesMeta: PEER_SETTINGS,
})

const NPM_LOCKFILE = z.object({
  lockfileVersion: z.union([z.literal(2), z.literal(3)]),
  packages: z.record(z.string(), PACKAGE),
})

type NpmPackage = z.output<typeof PACKAGE>

const MODULES_FOLDER = 'node_modules/'

function isInstalled(key: string): boolean {
  return key.includes(MODULES_FOLDER)
}

function parentFolder(folder: string): string {
  return folder.slice(0, Math.max(0, folder.lastIndexOf('/')))
}

function findKey(
  packages: Readonly<Record<string, NpmPackage>>,
  folder: string,
  name: string,
): string | undefined {
  const key = `${folder && `${folder}/`}${MODULES_FOLDER}${name}`
  const found = packages[key]
  if (found) return found.link ? found.resolved : key

  return folder === '' ? undefined : findKey(packages, parentFolder(folder), name)
}

export function readNpmLockfile(content: string): Lockfile | undefined {
  const parsed = NPM_LOCKFILE.safeParse(JSON.parse(content))
  if (!parsed.success) return undefined

  const { packages } = parsed.data

  function findKeys(folder: string, ...groups: readonly Readonly<Record<string, unknown>>[]) {
    return groups.flatMap(Object.keys).flatMap((name) => findKey(packages, folder, name) ?? [])
  }

  function findProductionKeys(folder: string, entry: NpmPackage): string[] {
    return findKeys(
      folder,
      entry.dependencies,
      entry.optionalDependencies,
      withoutOptionalPeers(entry.peerDependencies, entry.peerDependenciesMeta),
    )
  }

  const entries = Object.entries(packages).filter(([, { link }]) => !link)
  const ownEntries = entries.filter(([key]) => !isInstalled(key))

  const locked = entries.map(([key, entry]): [string, LockedPackage] => {
    const { name, version = '', resolved } = entry

    return [
      key,
      {
        name: name ?? key.slice(key.lastIndexOf(MODULES_FOLDER) + MODULES_FOLDER.length),
        version,
        isPublic: isInstalled(key) && version !== '' && isPublicTarball(resolved),
        dependencies: findProductionKeys(key, entry),
      },
    ]
  })

  return {
    manager: 'npm',
    packages: new Map(locked),
    production: ownEntries
      .flatMap(([key, entry]) => findProductionKeys(key, entry))
      .filter(isInstalled),
    development: ownEntries
      .flatMap(([key, entry]) => findKeys(key, entry.devDependencies))
      .filter(isInstalled),
  }
}
