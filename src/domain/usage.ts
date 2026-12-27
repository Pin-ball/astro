export const USAGES = [
  'repository',
  'hosting',
  'database',
  'auth',
  'email',
  'domain',
  'storage',
  'payment',
  'errorTracking',
  'analytics',
  'other',
] as const

export type Usage = (typeof USAGES)[number]
