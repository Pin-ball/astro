import type { Link } from '@src/domain/link'
import { useDraft } from '../workspace/useDraft'

export type LinkValues = {
  readonly usage: string
  readonly resource: string
  readonly environment: string
}

export function useLinkDraft({ id, usage, resource, environment }: Link) {
  return useDraft<LinkValues>(`links/${id}`, {
    usage: usage.value ?? '',
    resource: resource.value ?? '',
    environment: environment.value ?? 'all',
  })
}
