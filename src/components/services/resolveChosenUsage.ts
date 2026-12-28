import type { Usage } from '@src/domain/usage'

export function resolveChosenUsage(usages: readonly Usage[], chosenUsage: string): string {
  const [onlyUsage] = usages
  if (usages.length === 1 && onlyUsage) return onlyUsage

  return usages.find((usage) => usage === chosenUsage) ?? ''
}
