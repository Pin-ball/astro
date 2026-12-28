import type { Refusal } from './refusal'

const PROJECT_NAME = /^[\w.-]+$/

export function projectNamesFor(platform: string, fullName: string): string[] {
  const shortName = fullName.slice(fullName.lastIndexOf('/') + 1)
  const longName = fullName.replaceAll('/', '-')

  return [shortName, longName, `${longName}-${platform}`]
}

export function projectNameRefusal(
  name: string,
  otherNames: readonly string[],
): Refusal | undefined {
  if (!name) return 'name-missing'
  if (!PROJECT_NAME.test(name)) return 'name-invalid'

  const isTaken = otherNames.some((otherName) => otherName.toLowerCase() === name.toLowerCase())

  return isTaken ? 'name-taken' : undefined
}
