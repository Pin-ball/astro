import { CATALOG } from '@src/domain/catalog'
import { findCompetingLockfiles } from '@src/domain/dependencies/findCompetingLockfiles'
import type { Evidence, EvidenceKind } from '@src/domain/project'
import type { ProjectKind } from '@src/domain/projectLook'
import type { Usage } from '@src/domain/usage'
import type { DeclaredName } from './declaredName'
import { detectKind } from './detectKind'
import { readEnvNames } from './readEnvNames'
import { readPackageNames } from './readPackageNames'
import {
  isAuthored,
  isCommittedEnv,
  isEnvTemplate,
  isMainCode,
  isPackageManifest,
} from './repositoryFiles'
import type { ServiceSignals } from './serviceSignals'
import { SERVICE_SIGNALS } from './serviceSignals'
import { namesExternalAccess, withoutFrameworkPrefix } from './variableName'

export type RepositoryContent = {
  readonly paths: readonly string[]
  readonly contents: ReadonlyMap<string, string>
  readonly deployedHosts: readonly string[]
}

export type Signal = Pick<Evidence, 'kind' | 'signal' | 'file' | 'line'>

export type DetectedService = {
  readonly catalogKey: string
  readonly usage: Usage | null
  readonly signals: readonly Signal[]
}

export type Detection = {
  readonly kind: ProjectKind | null
  readonly services: readonly DetectedService[]
  readonly unknownSignals: readonly Signal[]
  readonly committedEnvFiles: readonly string[]
  readonly competingLockfiles: readonly string[]
  readonly unreadableFiles: readonly string[]
}

type UsageMatch = {
  readonly usage: Usage | null
  readonly signal: Signal
}

function toSignals(
  kind: EvidenceKind,
  file: string,
  declarations: readonly DeclaredName[],
): Signal[] {
  return declarations.map(({ name, line }) => ({ kind, signal: name, file, line }))
}

function readSignals(path: string, content: string | undefined): Signal[] | undefined {
  if (isPackageManifest(path)) {
    const packages = content === undefined ? undefined : readPackageNames(content)
    return packages && toSignals('package', path, packages)
  }
  if (isEnvTemplate(path)) {
    const names = content === undefined ? undefined : readEnvNames(content)
    return names && toSignals('variable', path, names)
  }

  return [{ kind: 'file', signal: path, file: path, line: null }]
}

function comparedText({ kind, signal }: Signal): string {
  return kind === 'variable' ? withoutFrameworkPrefix(signal) : signal
}

function findOnlyUsage(catalogKey: string): Usage | null {
  const [usage, ...otherUsages] = CATALOG.get(catalogKey)?.usages ?? []
  return usage !== undefined && otherUsages.length === 0 ? usage : null
}

function groupByUsage(catalogKey: string, matches: readonly UsageMatch[]): DetectedService[] {
  if (matches.length === 0) return []

  const preciseUsages = new Set(matches.flatMap(({ usage }) => usage ?? []))
  const usages = preciseUsages.size === 0 ? [null] : [...preciseUsages]

  return usages.map((usage) => ({
    catalogKey,
    usage,
    signals: matches
      .filter((match) => match.usage === usage || match.usage === null)
      .map(({ signal }) => signal),
  }))
}

function detectService(
  catalogKey: string,
  rules: ServiceSignals,
  signals: readonly Signal[],
): DetectedService[] {
  const onlyUsage = findOnlyUsage(catalogKey)
  const matches = signals.flatMap((signal) => {
    const text = comparedText(signal)
    const rule = rules[signal.kind]?.find(({ pattern }) => pattern.test(text))
    return rule ? [{ usage: rule.usage ?? onlyUsage, signal }] : []
  })

  return groupByUsage(catalogKey, matches)
}

export function detect({ paths, contents, deployedHosts }: RepositoryContent): Detection {
  const authoredPaths = paths.filter(isAuthored)
  const files = authoredPaths.map((path) => ({
    path,
    signals: readSignals(path, contents.get(path)),
  }))
  const deploymentSignals = deployedHosts.map(
    (host): Signal => ({ kind: 'deployment', signal: host, file: null, line: null }),
  )
  const signals = [...files.flatMap((file) => file.signals ?? []), ...deploymentSignals]
  const services = Object.entries(SERVICE_SIGNALS).flatMap(([catalogKey, rules]) =>
    detectService(catalogKey, rules, signals),
  )
  const recognizedSignals = new Set(services.flatMap((service) => service.signals))

  const mainPackages = signals
    .filter(({ kind, file }) => kind === 'package' && file !== null && isMainCode(file))
    .map(({ signal }) => signal)

  return {
    kind: detectKind(authoredPaths.filter(isMainCode), mainPackages),
    services,
    unknownSignals: signals.filter(
      (signal) =>
        signal.kind === 'variable' &&
        !recognizedSignals.has(signal) &&
        namesExternalAccess(comparedText(signal)),
    ),
    committedEnvFiles: authoredPaths.filter(isCommittedEnv),
    competingLockfiles: findCompetingLockfiles(authoredPaths.filter(isMainCode)),
    unreadableFiles: files.filter((file) => !file.signals).map(({ path }) => path),
  }
}
