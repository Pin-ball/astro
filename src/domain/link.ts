import { isSameText } from '@src/lib/isSameText'
import type { ResolvedField } from './resolveField'
import { resolveField } from './resolveField'
import type { Usage } from './usage'

export const LINK_ENVIRONMENTS = ['all', 'production', 'preview'] as const

export type LinkEnvironment = (typeof LINK_ENVIRONMENTS)[number]

export type LinkRecord = {
  readonly id: string
  readonly detectionKey: string | null
  readonly detectedUsage: Usage | null
  readonly manualUsage: Usage | null
  readonly detectedResource: string | null
  readonly manualResource: string | null
  readonly detectedEnvironment: LinkEnvironment | null
  readonly manualEnvironment: LinkEnvironment | null
  readonly rejectedAt: Date | null
  readonly missingSince: Date | null
}

export type Link = {
  readonly id: string
  readonly usage: ResolvedField<Usage>
  readonly resource: ResolvedField<string>
  readonly environment: ResolvedField<LinkEnvironment>
  readonly isManual: boolean
  readonly isRejected: boolean
  readonly missingSince: Date | null
}

export function resolveLink(record: LinkRecord): Link {
  return {
    id: record.id,
    usage: resolveField(record.detectedUsage, record.manualUsage),
    resource: resolveField(record.detectedResource, record.manualResource),
    environment: resolveField(record.detectedEnvironment, record.manualEnvironment),
    isManual: record.detectionKey === null,
    isRejected: record.rejectedAt !== null,
    missingSince: record.missingSince,
  }
}

export function activeLinks<ActiveLink extends Pick<Link, 'isRejected'>>(
  links: readonly ActiveLink[],
): ActiveLink[] {
  return links.filter((link) => !link.isRejected)
}

export function hasSameUse(
  first: Pick<Link, 'usage' | 'resource'>,
  second: Pick<Link, 'usage' | 'resource'>,
): boolean {
  return (
    first.usage.value === second.usage.value &&
    isSameText(first.resource.value ?? '', second.resource.value ?? '')
  )
}
