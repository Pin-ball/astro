import { fileName, folderOf } from '@src/domain/fileName'

const MANAGERS: ReadonlyMap<string, string> = new Map([
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
  ['npm-shrinkwrap.json', 'npm'],
  ['package-lock.json', 'npm'],
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
])

function findManager(path: string): string | undefined {
  return MANAGERS.get(fileName(path))
}

export function findCompetingLockfiles(paths: readonly string[]): string[] {
  const lockfiles = paths.filter((path) => findManager(path) !== undefined)

  return [...Map.groupBy(lockfiles, folderOf).values()]
    .filter((files) => new Set(files.map(findManager)).size > 1)
    .flat()
}
