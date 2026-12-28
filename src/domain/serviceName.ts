import { isSameText } from '@src/lib/isSameText'
import { normalizeText } from '@src/lib/normalizeText'
import { CATALOG } from './catalog'
import type { Refusal } from './refusal'

export function findCatalogKey(name: string): string | undefined {
  return [...CATALOG].find(([, service]) => isSameText(service.name, name))?.[0]
}

export function serviceNameRefusal(
  name: string,
  otherNames: readonly string[],
): Refusal | undefined {
  if (!normalizeText(name)) return 'name-missing'

  const isTaken =
    findCatalogKey(name) !== undefined ||
    otherNames.some((otherName) => isSameText(otherName, name))

  return isTaken ? 'name-taken' : undefined
}
