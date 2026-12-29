const DEFAULT_STATE = 'open'

export const SIDEBAR_STATES = [DEFAULT_STATE, 'closed'] as const

export type SidebarState = (typeof SIDEBAR_STATES)[number]

export const SIDEBAR_COOKIE = 'sidebar'

export function parseSidebar(value: string | undefined): SidebarState {
  return SIDEBAR_STATES.find((state) => state === value) ?? DEFAULT_STATE
}
