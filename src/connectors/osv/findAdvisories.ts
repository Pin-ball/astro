import { ConnectorError } from '@src/connectors/ConnectorError'
import type { RequestAccess } from '@src/connectors/request'
import { requestJson } from '@src/connectors/request'
import { compareVersions } from '@src/domain/dependencies/compareVersions'
import type { InstalledPackage } from '@src/domain/dependencies/installedPackage'
import type { Advisory, Severity, VulnerablePackage } from '@src/domain/vulnerability'
import { SEVERITIES } from '@src/domain/vulnerability'
import { mapInBatches } from '@src/lib/mapInBatches'
import type { z } from 'zod'
import { ADVISORY, MATCHES } from './schemas'

type Match = {
  readonly installed: InstalledPackage
  readonly advisoryId: string
}

type Query = {
  readonly installed: InstalledPackage
  readonly pageToken?: string
}

type AdvisoryRecord = z.output<typeof ADVISORY>

const API_URL = 'https://api.osv.dev/v1'
const ECOSYSTEM = 'npm'
const QUERIES_AT_ONCE = 1000
const DETAILS_READ_AT_ONCE = 20
const GITHUB_ADVISORY = 'GHSA-'

const ACCESS: RequestAccess = { headers: { 'Content-Type': 'application/json' } }

async function findMatches(queries: readonly Query[]): Promise<Match[]> {
  if (queries.length === 0) return []

  const { results } = await requestJson(new URL(`${API_URL}/querybatch`), ACCESS, MATCHES, {
    queries: queries.map(({ installed: { name, version }, pageToken }) => ({
      package: { name, ecosystem: ECOSYSTEM },
      version,
      page_token: pageToken,
    })),
  })

  if (results.length !== queries.length) throw new ConnectorError('unexpected-response')

  const matches = queries.flatMap(({ installed }, index) =>
    (results[index]?.vulns ?? []).map(({ id }) => ({ installed, advisoryId: id })),
  )
  const nextQueries = queries.flatMap(({ installed }, index) => {
    const pageToken = results[index]?.next_page_token

    return pageToken ? [{ installed, pageToken }] : []
  })

  return [...matches, ...(await findMatches(nextQueries))]
}

function readSeverity({ database_specific: details }: AdvisoryRecord): Severity {
  const level = details?.severity?.toLowerCase()

  return SEVERITIES.find((severity) => severity === level) ?? 'critical'
}

function findFixedVersion(
  { affected }: AdvisoryRecord,
  { name, version }: InstalledPackage,
): string | null {
  const [fixedVersion] = affected
    .filter(({ package: target }) => target?.name === name && target.ecosystem === ECOSYSTEM)
    .flatMap(({ ranges }) => ranges.flatMap(({ events }) => events))
    .flatMap(({ fixed }) => fixed ?? [])
    .filter((fixed) => compareVersions(fixed, version) > 0)
    .toSorted(compareVersions)

  return fixedVersion ?? null
}

function toAdvisory(record: AdvisoryRecord, installed: InstalledPackage): Advisory {
  const { id, aliases, summary } = record

  return {
    id,
    cve: aliases.find((alias) => alias.startsWith('CVE-')) ?? null,
    title: summary ?? id,
    severity: readSeverity(record),
    url: id.startsWith(GITHUB_ADVISORY)
      ? `https://github.com/advisories/${id}`
      : `https://osv.dev/vulnerability/${id}`,
    fixedVersion: findFixedVersion(record, installed),
  }
}

export async function findAdvisories(
  packages: readonly InstalledPackage[],
): Promise<VulnerablePackage[]> {
  const matches: Match[] = []
  for (let index = 0; index < packages.length; index += QUERIES_AT_ONCE) {
    const batch = packages.slice(index, index + QUERIES_AT_ONCE)
    matches.push(...(await findMatches(batch.map((installed) => ({ installed })))))
  }

  const ids = [...new Set(matches.map(({ advisoryId }) => advisoryId))]
  const records = await mapInBatches(ids, DETAILS_READ_AT_ONCE, async (id) => {
    const url = new URL(`${API_URL}/vulns/${encodeURIComponent(id)}`)

    return [id, await requestJson(url, ACCESS, ADVISORY)] as const
  })
  const recordsById = new Map(records)

  return [...Map.groupBy(matches, ({ installed }) => installed)].map(
    ([installed, packageMatches]) => ({
      ...installed,
      advisories: packageMatches.flatMap(({ advisoryId }) => {
        const record = recordsById.get(advisoryId)

        return record ? [toAdvisory(record, installed)] : []
      }),
    }),
  )
}
