import type { ProjectRepository } from '@src/domain/project'
import type { RepositorySecurity } from '@src/domain/security'
import type { Advisory, KnownAdvisory, KnownPackage } from '@src/domain/vulnerability'

export function createAdvisory(values: Partial<Advisory> = {}): Advisory {
  return {
    id: 'GHSA-a',
    cve: 'CVE-2026-1',
    title: 'Denial of service',
    severity: 'critical',
    url: 'https://github.com/advisories/GHSA-a',
    fixedVersion: '1.0.1',
    ...values,
  }
}

const DETECTED_AT = new Date('2026-12-01T00:00:00Z')

export function createKnownAdvisory(values: Partial<KnownAdvisory> = {}): KnownAdvisory {
  return { ...createAdvisory(values), detectedAt: DETECTED_AT, ...values }
}

export function createVulnerablePackage(values: Partial<KnownPackage> = {}): KnownPackage {
  const { name = 'ws' } = values

  return {
    manager: 'npm',
    name,
    version: '1.0.0',
    isProduction: true,
    dependencyPath: [name],
    advisories: [createKnownAdvisory()],
    ...values,
  }
}

export function createRepository(security: Partial<RepositorySecurity> = {}): ProjectRepository {
  return {
    id: 'repository',
    fullName: 'owner/app',
    folder: '',
    isTracked: true,
    lastCommit: null,
    environments: [],
    unreleased: null,
    pushedAt: null,
    flaggedFiles: [],
    failedWorkflows: null,
    security: {
      isAudited: true,
      vulnerablePackages: [],
      pendingFixes: [],
      supportEnds: [],
      ...security,
    },
  }
}
