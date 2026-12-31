import { isSameText } from '@src/lib/isSameText'
import type { ResolvedField } from './resolveField'
import { resolveField } from './resolveField'
import type { Usage } from './usage'

export const SERVICE_ENVIRONMENTS = ['all', 'production', 'preview'] as const

export type ServiceEnvironment = (typeof SERVICE_ENVIRONMENTS)[number]

export type ProjectServiceRecord = {
  readonly id: string
  readonly detectionKey: string | null
  readonly detectedUsage: Usage | null
  readonly manualUsage: Usage | null
  readonly resource: { readonly name: string; readonly readAt: Date | null } | null
  readonly manualResource: string | null
  readonly detectedEnvironment: ServiceEnvironment | null
  readonly manualEnvironment: ServiceEnvironment | null
  readonly rejectedAt: Date | null
  readonly missingSince: Date | null
}

export type ProjectService = {
  readonly id: string
  readonly usage: ResolvedField<Usage>
  readonly resource: ResolvedField<string>
  readonly environment: ResolvedField<ServiceEnvironment>
  readonly isManual: boolean
  readonly isRejected: boolean
  readonly missingSince: Date | null
}

function visibleName({ resource }: Pick<ProjectServiceRecord, 'resource'>): string | null {
  return resource?.readAt ? resource.name : null
}

export function resolveProjectService(record: ProjectServiceRecord): ProjectService {
  return {
    id: record.id,
    usage: resolveField(record.detectedUsage, record.manualUsage),
    resource: resolveField(visibleName(record), record.manualResource),
    environment: resolveField(record.detectedEnvironment, record.manualEnvironment),
    isManual: record.detectionKey === null,
    isRejected: record.rejectedAt !== null,
    missingSince: record.missingSince,
  }
}

export function activeLinks<ActiveLink extends Pick<ProjectService, 'isRejected'>>(
  links: readonly ActiveLink[],
): ActiveLink[] {
  return links.filter((link) => !link.isRejected)
}

export function hasSameUse(
  first: Pick<ProjectService, 'usage' | 'resource'>,
  second: Pick<ProjectService, 'usage' | 'resource'>,
): boolean {
  return (
    first.usage.value === second.usage.value &&
    isSameText(first.resource.value ?? '', second.resource.value ?? '')
  )
}
