import { createContext, use } from 'react'

export const SidebarOpenContext = createContext(true)

export function useIsSidebarOpen(): boolean {
  return use(SidebarOpenContext)
}
