import { isDeepStrictEqual } from 'node:util'

type SavedRow = {
  readonly id: string
  readonly detectedAt: Date
}

type RowComparison<Previous, Next> = {
  readonly previousRows: readonly Previous[]
  readonly nextRows: readonly Next[]
  readonly keyOf: (row: Previous | Next) => string
  readonly findOrigin?: (row: Next) => Date | undefined
  readonly now: Date
}

type RowChanges<Next> = {
  readonly created: readonly (Next & { readonly detectedAt: Date })[]
  readonly updated: readonly { readonly id: string; readonly values: Next }[]
  readonly removedIds: readonly string[]
}

function hasChanged(previous: object, next: object): boolean {
  return Object.entries(next).some(
    ([field, value]) => !isDeepStrictEqual(Reflect.get(previous, field), value),
  )
}

export function compareRows<Previous extends SavedRow, Next extends object>({
  previousRows,
  nextRows,
  keyOf,
  findOrigin,
  now,
}: RowComparison<Previous, Next>): RowChanges<Next> {
  const previousByKey = new Map(previousRows.map((row) => [keyOf(row), row]))
  const nextByKey = new Map(nextRows.map((row) => [keyOf(row), row]))

  return {
    created: [...nextByKey]
      .filter(([key]) => !previousByKey.has(key))
      .map(([, row]) => ({ ...row, detectedAt: findOrigin?.(row) ?? now })),
    updated: [...nextByKey].flatMap(([key, values]) => {
      const previous = previousByKey.get(key)

      return previous && hasChanged(previous, values) ? [{ id: previous.id, values }] : []
    }),
    removedIds: previousRows.filter((row) => !nextByKey.has(keyOf(row))).map(({ id }) => id),
  }
}
