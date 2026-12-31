export type PackageManager = 'npm' | 'pnpm'

export type InstalledPackage = {
  readonly manager: PackageManager
  readonly name: string
  readonly version: string
  readonly isProduction: boolean
  readonly dependencyPath: readonly string[]
}

export type LockedPackage = {
  readonly name: string
  readonly version: string
  readonly isPublic: boolean
  readonly dependencies: readonly string[]
}

export type Lockfile = {
  readonly manager: PackageManager
  readonly packages: ReadonlyMap<string, LockedPackage>
  readonly production: readonly string[]
  readonly development: readonly string[]
}

type Visit = {
  readonly key: string
  readonly parents: readonly string[]
}

export function listInstalledPackages(lockfile: Lockfile): InstalledPackage[] {
  const visitedKeys = new Set<string>()
  const installed = new Map<string, InstalledPackage>()

  function visit(rootKeys: readonly string[], isProduction: boolean): void {
    const queue: Visit[] = rootKeys.map((key) => ({ key, parents: [] }))

    for (const { key, parents } of queue) {
      const locked = lockfile.packages.get(key)
      if (!locked || visitedKeys.has(key)) continue

      visitedKeys.add(key)
      const { name, version, isPublic, dependencies } = locked
      const dependencyPath = [...parents, name]
      const identity = `${name}@${version}`
      if (isPublic && !installed.has(identity)) {
        installed.set(identity, {
          manager: lockfile.manager,
          name,
          version,
          isProduction,
          dependencyPath,
        })
      }

      queue.push(
        ...dependencies.map((dependency) => ({ key: dependency, parents: dependencyPath })),
      )
    }
  }

  visit(lockfile.production, true)
  visit(lockfile.development, false)

  return [...installed.values()]
}

export function mergePackages<Item extends InstalledPackage>(packages: readonly Item[]): Item[] {
  const productionLast = packages.toSorted(
    (first, second) => Number(first.isProduction) - Number(second.isProduction),
  )

  return [...new Map(productionLast.map((item) => [`${item.name}@${item.version}`, item])).values()]
}
