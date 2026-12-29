import type { TreeEntry } from './schemas'

const SYMLINK_MODE = '120000'

export function encodePath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/')
}

export function listFilePaths(entries: readonly TreeEntry[]): string[] {
  return entries
    .filter(({ type, mode }) => type === 'blob' && mode !== SYMLINK_MODE)
    .map(({ path }) => path)
}
