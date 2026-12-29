import { z } from 'zod'

export const DATE = z.iso.datetime({ offset: true }).transform((text) => new Date(text))

export const TREE_ENTRIES = z.array(
  z.object({ path: z.string(), type: z.string(), mode: z.string() }),
)

export type TreeEntry = z.output<typeof TREE_ENTRIES>[number]
