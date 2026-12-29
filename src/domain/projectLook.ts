export const PROJECT_KINDS = [
  'website',
  'webApp',
  'mobileApp',
  'api',
  'cli',
  'game',
  'other',
] as const

export const PROJECT_COLORS = [
  'yellow',
  'green',
  'teal',
  'sky',
  'blue',
  'violet',
  'pink',
  'red',
] as const

export type ProjectKind = (typeof PROJECT_KINDS)[number]

export type ProjectColor = (typeof PROJECT_COLORS)[number]

export type ProjectLook = {
  readonly kind: ProjectKind | null
  readonly color: ProjectColor
}

function distanceBetween(first: ProjectColor, second: ProjectColor): number {
  const gap = Math.abs(PROJECT_COLORS.indexOf(first) - PROJECT_COLORS.indexOf(second))

  return Math.min(gap, PROJECT_COLORS.length - gap)
}

export function chooseProjectColor(usedColors: readonly ProjectColor[]): ProjectColor {
  const candidates = PROJECT_COLORS.map((color) => ({
    color,
    useCount: usedColors.filter((usedColor) => usedColor === color).length,
  }))
  const lowestCount = Math.min(...candidates.map(({ useCount }) => useCount))
  const busierColors = candidates.filter(({ useCount }) => useCount > lowestCount)

  const ranked = candidates
    .filter(({ useCount }) => useCount === lowestCount)
    .map(({ color }) => ({
      color,
      distance: Math.min(...busierColors.map((busier) => distanceBetween(color, busier.color))),
    }))
    .toSorted((first, second) => second.distance - first.distance)

  return ranked[0]?.color ?? PROJECT_COLORS[0]
}
