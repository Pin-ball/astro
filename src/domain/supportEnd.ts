export type RuntimeProduct = 'nodejs' | 'nextjs'

export type Runtime = {
  readonly product: RuntimeProduct
  readonly version: string
  readonly url: string
}

export type SupportEnd = Runtime & {
  readonly endsAt: Date
  readonly advisedVersion: string | null
}

export function mergeRuntimes<Item extends Omit<Runtime, 'url'>>(
  runtimes: readonly Item[],
): Item[] {
  return [...new Map(runtimes.map((item) => [`${item.product}@${item.version}`, item])).values()]
}
