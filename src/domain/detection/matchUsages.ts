import type { Usage } from '@src/domain/usage'

export type LinkUsage = {
  readonly id: string
  readonly isManual: boolean
  readonly detectedUsage: Usage | null
  readonly manualUsage: Usage | null
}

type UsageReading = { readonly usage: Usage | null }

export type LinkMatch<Reading extends UsageReading> = {
  readonly reading: Reading
  readonly projectServiceIds: readonly string[]
}

function isOpen({ isManual, detectedUsage }: LinkUsage): boolean {
  return !isManual && detectedUsage === null
}

function findLinksUsedFor(links: readonly LinkUsage[], usage: Usage): LinkUsage[] {
  const detectedLinks = links.filter((link) => link.detectedUsage === usage)
  if (detectedLinks.length > 0) return detectedLinks

  return links.filter((link) => (link.manualUsage ?? link.detectedUsage) === usage)
}

export function matchUsages<Reading extends UsageReading>(
  links: readonly LinkUsage[],
  readings: readonly Reading[],
): LinkMatch<Reading>[] {
  const directMatches = readings.map((reading) => ({
    reading,
    links: reading.usage === null ? links : findLinksUsedFor(links, reading.usage),
  }))
  const matchedLinks = new Set(directMatches.flatMap((match) => match.links))
  const freeOpenLinks = links.filter((link) => isOpen(link) && !matchedLinks.has(link))

  const matches: LinkMatch<Reading>[] = []
  for (const { reading, links: directLinks } of directMatches) {
    const chosenLinks = directLinks.length > 0 ? directLinks : freeOpenLinks.splice(0, 1)
    matches.push({ reading, projectServiceIds: chosenLinks.map(({ id }) => id) })
  }

  return matches
}
