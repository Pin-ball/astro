import type { Refusal } from './refusal'

const PROJECT_NAME = /^[\w.-]+$/

export function projectNameRefusal(
  name: string,
  otherNames: readonly string[],
): Refusal | undefined {
  if (!name) return 'name-missing'
  if (!PROJECT_NAME.test(name)) return 'name-invalid'

  const isTaken = otherNames.some((otherName) => otherName.toLowerCase() === name.toLowerCase())

  return isTaken ? 'name-taken' : undefined
}
