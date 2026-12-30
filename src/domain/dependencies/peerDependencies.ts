import { z } from 'zod'

export const PEER_SETTINGS = z
  .record(z.string(), z.object({ optional: z.boolean().default(false) }))
  .default({})

export function withoutOptionalPeers<Value>(
  dependencies: Readonly<Record<string, Value>>,
  peerSettings: z.output<typeof PEER_SETTINGS>,
): Record<string, Value> {
  return Object.fromEntries(
    Object.entries(dependencies).filter(([name]) => !peerSettings[name]?.optional),
  )
}
