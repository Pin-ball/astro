import { useDraft } from '@src/components/workspace/useDraft'
import type { Service } from '@src/domain/service'

export function useServiceDraft({ id, name, usages }: Service) {
  return useDraft<Readonly<Record<'name' | 'usage', string>>>(`services/${id}`, {
    name,
    usage: usages[0] ?? '',
  })
}
