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

function fileName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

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

export function listFilesToRead(paths: readonly string[]): string[] {
  return paths.filter(
    (path) => isAuthored(path) && (isPackageManifest(path) || isEnvTemplate(path)),
  )
}
