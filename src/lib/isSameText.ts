import { normalizeText } from './normalizeText'

export function isSameText(first: string, second: string): boolean {
  return normalizeText(first) === normalizeText(second)
}
