import type { Service } from '@src/domain/service'
import { useDraft } from '../workspace/useDraft'

export function useServiceDraft({ id, name, usages }: Service) {
  return useDraft<Readonly<Record<'name' | 'usage', string>>>(`services/${id}`, {
    name,
    usage: usages[0] ?? '',
  })
}
