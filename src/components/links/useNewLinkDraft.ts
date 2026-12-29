import { useDraft } from '@src/components/workspace/useDraft'

const EMPTY_LINK = { name: '', usage: '', resource: '', environment: 'all' }

export type NewLinkValues = typeof EMPTY_LINK

export function useNewLinkDraft(owner: `projects/${string}` | `questions/${string}`) {
  return useDraft(`${owner}/new-link`, EMPTY_LINK)
}
