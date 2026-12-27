export const PROJECT_STATES = ['active', 'paused', 'archived'] as const

export type ProjectState = (typeof PROJECT_STATES)[number]
