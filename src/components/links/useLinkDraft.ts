import { useDraft } from '@src/components/workspace/useDraft'
import type { ProjectService } from '@src/domain/projectService'

export type LinkValues = {
  readonly usage: string
  readonly resource: string
  readonly environment: string
}

export function useLinkDraft({ id, usage, resource, environment }: ProjectService) {
  return useDraft<LinkValues>(`links/${id}`, {
    usage: usage.value ?? '',
    resource: resource.value ?? '',
    environment: environment.value ?? 'all',
  })
}
