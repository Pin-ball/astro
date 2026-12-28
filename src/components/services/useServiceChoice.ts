import type { KnownService } from '@src/domain/service'
import { findKnownService } from '@src/domain/service'
import { USAGES } from '@src/domain/usage'
import { resolveChosenUsage } from './resolveChosenUsage'
import { useUsageOptions } from './useUsageOptions'

type ServiceValues = {
  readonly name: string
  readonly usage: string
}

export function useServiceChoice(services: readonly KnownService[], values: ServiceValues) {
  const knownService = findKnownService(services, values.name)
  const usages = knownService?.usages ?? USAGES

  return {
    service: knownService ?? { catalogKey: null, name: values.name },
    usage: resolveChosenUsage(usages, values.usage),
    usageOptions: useUsageOptions(usages),
  }
}
