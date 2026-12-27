import { CATALOG } from './catalog'
import type { Refusal } from './refusal'

export function normalizeServiceName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function findCatalogKey(name: string): string | undefined {
  const normalizedName = normalizeServiceName(name)

  return [...CATALOG].find(
    ([, service]) => normalizeServiceName(service.name) === normalizedName,
  )?.[0]
}

export function serviceNameRefusal(
  name: string,
  otherNames: readonly string[],
): Refusal | undefined {
  const normalizedName = normalizeServiceName(name)
  if (!normalizedName) return 'name-missing'

  const isTaken =
    findCatalogKey(name) !== undefined ||
    otherNames.some((otherName) => normalizeServiceName(otherName) === normalizedName)

  return isTaken ? 'name-taken' : undefined
}
