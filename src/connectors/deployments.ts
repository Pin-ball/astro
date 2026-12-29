export const MAX_ENVIRONMENTS = 5

const MAX_PAGES = 5

export function httpsAddress(address: string | null | undefined): string | null {
  return address?.startsWith('https://') ? address : null
}

export async function collectProductionFirst<Item>(
  pages: AsyncIterable<readonly Item[]>,
  isProduction: (item: Item) => boolean,
): Promise<Item[]> {
  const items: Item[] = []
  let pageCount = 0
  for await (const page of pages) {
    items.push(...page)
    pageCount += 1
    if (pageCount === MAX_PAGES || page.some(isProduction)) break
  }

  return items.toSorted(
    (first, second) => Number(isProduction(second)) - Number(isProduction(first)),
  )
}
