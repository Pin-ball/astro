import type { Highlight } from '@src/domain/graph/emphasis'
import type { Dispatch, ReactNode, SetStateAction } from 'react'
import { createContext, use, useState } from 'react'
import type { ListSettings } from './listSettings'

export type Draft = Readonly<Record<string, string>>

type Workspace = {
  readonly drafts: Readonly<Record<string, Draft>>
  readonly setDrafts: Dispatch<SetStateAction<Readonly<Record<string, Draft>>>>
  readonly lists: Readonly<Record<string, ListSettings>>
  readonly setLists: Dispatch<SetStateAction<Readonly<Record<string, ListSettings>>>>
  readonly highlight: Highlight | null
  readonly setHighlight: Dispatch<SetStateAction<Highlight | null>>
}

const WorkspaceContext = createContext<Workspace | undefined>(undefined)

export function useWorkspace(): Workspace {
  const workspace = use(WorkspaceContext)
  if (!workspace) throw new Error('useWorkspace needs a WorkspaceProvider')

  return workspace
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [drafts, setDrafts] = useState<Workspace['drafts']>({})
  const [lists, setLists] = useState<Workspace['lists']>({})
  const [highlight, setHighlight] = useState<Workspace['highlight']>(null)

  return (
    <WorkspaceContext value={{ drafts, setDrafts, lists, setLists, highlight, setHighlight }}>
      {children}
    </WorkspaceContext>
  )
}
