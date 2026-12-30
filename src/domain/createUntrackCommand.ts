export function createUntrackCommand(path: string): string {
  const argument = /^[\w./-]+$/.test(path) ? path : `'${path.replaceAll("'", "'\\''")}'`

  return `git rm --cached -- ${argument}`
}
