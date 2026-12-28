export async function mapInBatches<Item, Result>(
  items: readonly Item[],
  batchSize: number,
  run: (item: Item) => Promise<Result>,
): Promise<Result[]> {
  const results: Result[] = []
  for (let index = 0; index < items.length; index += batchSize) {
    results.push(...(await Promise.all(items.slice(index, index + batchSize).map(run))))
  }

  return results
}
