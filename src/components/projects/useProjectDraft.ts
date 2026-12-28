import type { Project } from '@src/domain/project'
import { useDraft } from '../workspace/useDraft'

export function useProjectDraft({ id, name, description, address, state }: Project) {
  return useDraft<Readonly<Record<'name' | 'description' | 'address' | 'state', string>>>(
    `projects/${id}`,
    { name, description: description.value ?? '', address: address.value ?? '', state },
  )
}
