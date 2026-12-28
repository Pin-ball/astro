import { useDraft } from '../workspace/useDraft'

const EMPTY_LINK = { name: '', usage: '', resource: '', environment: 'all' }

export function useNewLinkDraft(projectId: string) {
  return useDraft(`projects/${projectId}/new-link`, EMPTY_LINK)
}
