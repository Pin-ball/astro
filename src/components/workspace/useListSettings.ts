import type { ListSettings } from './listSettings'
import { INITIAL_LIST_SETTINGS } from './listSettings'
import { useWorkspace } from './WorkspaceProvider'

export function useListSettings(name: string) {
  const { lists, setLists } = useWorkspace()

  return {
    settings: lists[name] ?? INITIAL_LIST_SETTINGS,
    change: (changes: Partial<ListSettings>): void =>
      setLists((current) => ({
        ...current,
        [name]: { ...(current[name] ?? INITIAL_LIST_SETTINGS), ...changes },
      })),
  }
}
