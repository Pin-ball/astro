import { compareVersions } from './compareVersions'
import type { InstalledPackage, PackageManager } from './installedPackage'

export type UpdateCommand = {
  readonly text: string
  readonly canBeMajor: boolean
}

type FixablePackage = InstalledPackage & { readonly fixedVersion: string | null }

const COMMANDS: Record<PackageManager, { readonly choose: string; readonly update: string }> = {
  npm: { choose: 'npm install', update: 'npm update' },
  pnpm: { choose: 'pnpm update -r', update: 'pnpm update -r' },
}

function compatibleLimit(version: string): string {
  const [major = 0, minor = 0, patch = 0] = version.split(/[.+-]/, 3).map(Number)
  if (major > 0) return `${major + 1}.0.0-0`

  return minor > 0 ? `0.${minor + 1}.0-0` : `0.0.${patch + 1}-0`
}

function isCompatible(installed: string, target: string): boolean {
  return compareVersions(target, compatibleLimit(installed)) < 0
}

function listManagerCommands(
  manager: PackageManager,
  dependency: string,
  packages: readonly FixablePackage[],
): UpdateCommand[] {
  const fixes = packages.flatMap(({ name, version, fixedVersion }) =>
    fixedVersion === null
      ? []
      : [{ name, version, fixedVersion, isMajor: !isCompatible(version, fixedVersion) }],
  )
  const { choose, update } = COMMANDS[manager]
  const ownFixes = fixes.filter(({ name }) => name === dependency)
  const indirectFixes = fixes.filter(({ name }) => name !== dependency)
  const compatibleNames = new Set(
    indirectFixes.filter(({ isMajor }) => !isMajor).map(({ name }) => name),
  )
  const ownVersion = ownFixes
    .map(({ fixedVersion }) => fixedVersion)
    .toSorted(compareVersions)
    .at(-1)
  const needsLatest = indirectFixes.some(({ isMajor }) => isMajor)
  const chosenVersion = needsLatest ? 'latest' : ownVersion

  return [
    ...(compatibleNames.size > 0
      ? [{ text: [update, ...compatibleNames].join(' '), canBeMajor: false }]
      : []),
    ...(chosenVersion
      ? [
          {
            text: `${choose} ${dependency}@${chosenVersion}`,
            canBeMajor:
              needsLatest || ownFixes.some(({ version }) => !isCompatible(version, chosenVersion)),
          },
        ]
      : []),
  ]
}

export function listUpdateCommands(
  dependency: string,
  packages: readonly FixablePackage[],
): UpdateCommand[] {
  return [...Map.groupBy(packages, ({ manager }) => manager)].flatMap(
    ([manager, managedPackages]) => listManagerCommands(manager, dependency, managedPackages),
  )
}
