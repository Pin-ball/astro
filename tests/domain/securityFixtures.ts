import type { ProjectRepository } from '@src/domain/project'
import type { RepositorySecurity } from '@src/domain/security'
import type { Advisory, VulnerablePackage } from '@src/domain/vulnerability'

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

export function createVulnerablePackage(
  values: Partial<VulnerablePackage> = {},
): VulnerablePackage {
  const { name = 'ws' } = values

  return {
    manager: 'npm',
    name,
    version: '1.0.0',
    isProduction: true,
    path: [name],
    advisories: [createAdvisory()],
    ...values,
  }
}

export function createRepository(security: Partial<RepositorySecurity> = {}): ProjectRepository {
  return {
    id: 'repository',
    fullName: 'owner/app',
    path: '',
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
