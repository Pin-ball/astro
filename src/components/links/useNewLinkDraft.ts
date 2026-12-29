import { useDraft } from '@src/components/workspace/useDraft'
import { useWorkspace } from '@src/components/workspace/WorkspaceProvider'

const EMPTY_LINK = { name: '', usage: '', resource: '', environment: 'all' }

export type NewLinkValues = typeof EMPTY_LINK

type DraftOwner = `projects/${string}` | `questions/${string}`

function draftKeyOf(owner: DraftOwner): string {
  return `${owner}/new-link`
}

export function useNewLinkDraft(owner: DraftOwner) {
  return useDraft(draftKeyOf(owner), EMPTY_LINK)
}

export function useHasNewLinkDraft(owners: readonly DraftOwner[]): boolean {
  const { drafts } = useWorkspace()

  return owners.some((owner) => drafts[draftKeyOf(owner)] !== undefined)
}
