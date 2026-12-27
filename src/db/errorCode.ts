export function errorCode(error: unknown): string {
  if (!(error instanceof Error)) return 'UNKNOWN'
  if ('code' in error && typeof error.code === 'string') return error.code

  return error.cause ? errorCode(error.cause) : 'UNKNOWN'
}
