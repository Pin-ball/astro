import { isMainCode, isPackageManifest } from '@src/domain/detection/repositoryFiles'
import { mergeRuntimes } from '@src/domain/supportEnd'
import type { InstalledPackage } from './installedPackage'
import { mergePackages } from './installedPackage'
import { isLockfile, readLockfile } from './readLockfile'
import { readPrivateScopes } from './readPrivateScopes'
import type { DeclaredRuntime } from './readRuntimes'
import {
  findNextVersions,
  isNodeVersionFile,
  readNodeEngine,
  readNodeVersion,
} from './readRuntimes'

export type LocatedRuntime = DeclaredRuntime & { readonly file: string }

export type Dependencies = {
  readonly packages: readonly InstalledPackage[] | null
  readonly runtimes: readonly LocatedRuntime[]
  readonly unreadableFiles: readonly string[]
}

function readNodeRuntimes(path: string, content: string): DeclaredRuntime[] {
  if (isNodeVersionFile(path)) return readNodeVersion(content)

  return isPackageManifest(path) ? readNodeEngine(content) : []
}

export function readDependencies(contents: ReadonlyMap<string, string>): Dependencies {
  const files = [...contents].filter(([path]) => isMainCode(path))
  const privateScopes = readPrivateScopes(files)
  const lockfiles = files
    .filter(([path]) => isLockfile(path))
    .map(([file, content]) => ({ file, packages: readLockfile(file, content, privateScopes) }))
  const readPackages = lockfiles.flatMap(({ packages }) => packages ?? [])

  const runtimes = [
    ...files.flatMap(([file, content]) =>
      readNodeRuntimes(file, content).map((runtime) => ({ ...runtime, file })),
    ),
    ...lockfiles.flatMap(({ file, packages = [] }) =>
      findNextVersions(packages).map((runtime) => ({ ...runtime, file })),
    ),
  ]

  return {
    packages: lockfiles.some(({ packages }) => packages) ? mergePackages(readPackages) : null,
    runtimes: mergeRuntimes(runtimes),
    unreadableFiles: lockfiles.flatMap(({ file, packages }) => (packages ? [] : [file])),
  }
}
