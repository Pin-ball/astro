export const LIST_WIDTH_LIMITS_PX = { min: 280, max: 560 }

export const LIST_WIDTH_COOKIE = 'list-width'

export function limitListWidth(width: number): number {
  const { min, max } = LIST_WIDTH_LIMITS_PX

  return Math.min(max, Math.max(min, Math.round(width)))
}

export function parseListWidth(value: string | undefined): number | null {
  const width = Number.parseInt(value ?? '', 10)

  return Number.isNaN(width) ? null : limitListWidth(width)
}
