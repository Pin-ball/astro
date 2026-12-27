import { CATALOG } from './catalog'
import type { Usage } from './usage'

export type ServiceOrigin = {
  readonly catalogKey: string | null
  readonly name: string | null
  readonly usage: Usage | null
}

export type ServiceDescription = {
  readonly name: string
  readonly usages: readonly Usage[]
  readonly isManual: boolean
}

export function describeService({ catalogKey, name, usage }: ServiceOrigin): ServiceDescription {
  if (catalogKey === null) {
    return { name: name ?? '', usages: usage === null ? [] : [usage], isManual: true }
  }

  const service = CATALOG.get(catalogKey) ?? { name: catalogKey, usages: [] }
  return { ...service, isManual: false }
}
