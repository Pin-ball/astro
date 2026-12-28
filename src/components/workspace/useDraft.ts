import type { Draft } from './WorkspaceProvider'
import { useWorkspace } from './WorkspaceProvider'

type DraftHandle<Fields extends Draft> = {
  readonly isOpen: boolean
  readonly initialValues: Fields
  readonly values: Fields
  readonly open: () => void
  readonly change: (changes: Partial<Fields>) => void
  readonly discard: () => void
}

export function useDraft<Fields extends Draft>(
  key: string,
  initialValues: Fields,
): DraftHandle<Fields> {
  const { drafts, setDrafts } = useWorkspace()
  const draft = drafts[key]

  return {
    isOpen: draft !== undefined,
    initialValues,
    values: { ...initialValues, ...draft },
    open: () => setDrafts((current) => ({ ...current, [key]: current[key] ?? {} })),
    change: (changes) =>
      setDrafts((current) => ({ ...current, [key]: { ...current[key], ...changes } })),
    discard: () => setDrafts(({ [key]: _, ...others }) => others),
  }
}
