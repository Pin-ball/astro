import { isLockfile } from '@src/domain/dependencies/readLockfile'
import { isRegistryFile } from '@src/domain/dependencies/readPrivateScopes'
import { isNodeVersionFile } from '@src/domain/dependencies/readRuntimes'
import { fileName } from '@src/domain/fileName'

const IGNORED_FOLDERS = new Set([
  '.next',
  '.yarn',
  'build',
  'coverage',
  'dist',
  'node_modules',
  'out',
  'vendor',
])

const SIDE_FOLDER = /(?:^|\/)(?:docs|e2e|examples|templates|\.[^/]+)\//

const ENV_FILE = /^\.env(?:\.|$)/
const ENV_TEMPLATE = /^\.env\.(?:.+\.)?(?:example|sample|template)$/
const ENCRYPTED_ENV_FILE = '.env.vault'

export function isAuthored(path: string): boolean {
  return !path
    .split('/')
    .slice(0, -1)
    .some((folder) => IGNORED_FOLDERS.has(folder))
}

export function isMainCode(path: string): boolean {
  return !SIDE_FOLDER.test(path)
}

export function isPackageManifest(path: string): boolean {
  return fileName(path) === 'package.json'
}

export function isEnvTemplate(path: string): boolean {
  return ENV_TEMPLATE.test(fileName(path))
}

export function isCommittedEnv(path: string): boolean {
  const name = fileName(path)
  return ENV_FILE.test(name) && !ENV_TEMPLATE.test(name) && name !== ENCRYPTED_ENV_FILE
}

function isDependencyFile(path: string): boolean {
  return isMainCode(path) && (isLockfile(path) || isNodeVersionFile(path) || isRegistryFile(path))
}

export function listDependencyFiles(paths: readonly string[]): string[] {
  return paths.filter((path) => isAuthored(path) && isDependencyFile(path))
}

export function listFilesToRead(paths: readonly string[]): string[] {
  return paths.filter(
    (path) =>
      isAuthored(path) &&
      (isPackageManifest(path) || isEnvTemplate(path) || isDependencyFile(path)),
  )
}
