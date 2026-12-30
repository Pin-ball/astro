import { fileName } from '@src/domain/fileName'
import type { InstalledPackage, Lockfile } from './installedPackage'
import { listInstalledPackages } from './installedPackage'
import { readNpmLockfile } from './readNpmLockfile'
import { readPnpmLockfile } from './readPnpmLockfile'
import { isInPrivateScope } from './readPrivateScopes'

const READERS: ReadonlyMap<string, (content: string) => Lockfile | undefined> = new Map([
  ['package-lock.json', readNpmLockfile],
  ['pnpm-lock.yaml', readPnpmLockfile],
])

function findReader(path: string) {
  return READERS.get(fileName(path))
}

export function isLockfile(path: string): boolean {
  return findReader(path) !== undefined
}

export function readLockfile(
  path: string,
  content: string,
  privateScopes: ReadonlySet<string> = new Set(),
): InstalledPackage[] | undefined {
  try {
    const lockfile = findReader(path)?.(content)

    if (!lockfile) return undefined

    const packages = listInstalledPackages(lockfile).filter(
      ({ name }) => !isInPrivateScope(name, privateScopes),
    )
    const hasDependencies = lockfile.production.length + lockfile.development.length > 0

    return packages.length === 0 && hasDependencies ? undefined : packages
  } catch {
    return undefined
  }
}
