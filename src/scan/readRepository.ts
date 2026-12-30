import type {
  CodeReader,
  Connector,
  RemoteRepository,
  SecuritySources,
} from '@src/connectors/contract'
import { readDependencies } from '@src/domain/dependencies/readDependencies'
import type { DeployedEnvironment, Deployment, DeploymentWithUrl } from '@src/domain/deployment'
import { deployedAddress, detectedText } from '@src/domain/detectedText'
import type { DetectedService, Signal } from '@src/domain/detection/detect'
import { detect } from '@src/domain/detection/detect'
import { listFilesToRead } from '@src/domain/detection/repositoryFiles'
import type { FailedWorkflow, FlaggedFile, FlaggedFileKind } from '@src/domain/repositoryHealth'
import type {
  EvidenceReading,
  RepositoryReading,
  RepositoryReference,
  ServiceReading,
} from '@src/domain/repositoryReading'
import { looksLikeSecret } from '@src/domain/secrets'
import { readContents } from './readContents'
import { readPendingFixes } from './readPendingFixes'
import { readSecurity } from './readSecurity'
import { readUnreleased } from './readUnreleased'

export type RepositorySources = {
  readonly code: CodeReader
  readonly security: SecuritySources
}

type CodeReading = Pick<
  RepositoryReading,
  | 'kind'
  | 'services'
  | 'unknownVariables'
  | 'audit'
  | 'supportEnds'
  | 'flaggedFiles'
  | 'isCodePartial'
>

type OnlineDeployment = Deployment & { readonly address: string }

const EMPTY_CODE: CodeReading = {
  kind: null,
  services: [],
  unknownVariables: [],
  audit: { kind: 'impossible' },
  supportEnds: [],
  flaggedFiles: [],
  isCodePartial: false,
}

async function readEnvironments(
  code: CodeReader,
  repository: RepositoryReference,
): Promise<DeployedEnvironment<DeploymentWithUrl>[]> {
  const environments = await code.listEnvironments(repository)

  function withCommitUrl(deployment: Deployment): DeploymentWithUrl {
    return {
      ...deployment,
      address: deployedAddress(deployment.address),
      commitUrl: code.commitUrl(repository, deployment.commit),
    }
  }

  return environments.map((environment) => ({
    ...environment,
    latest: withCommitUrl(environment.latest),
    online: environment.online && withCommitUrl(environment.online),
  }))
}

function listOnlineDeployments(
  environments: readonly DeployedEnvironment[],
): Map<string, OnlineDeployment> {
  return new Map(
    environments.flatMap(({ online }) => {
      const address = online?.address

      return online && address ? [[new URL(address).hostname, { ...online, address }]] : []
    }),
  )
}

function holdsSecret({ signal, file }: Signal): boolean {
  return looksLikeSecret(signal) || (file !== null && looksLikeSecret(file))
}

async function readCode(
  { code, security }: RepositorySources,
  repository: RemoteRepository,
  commit: string,
  environments: readonly DeployedEnvironment[],
): Promise<CodeReading> {
  const { paths, isTruncated } = await code.listFiles(repository, commit)
  const contents = await readContents(code, repository, commit, listFilesToRead(paths))
  const { packages, runtimes, unreadableFiles: unreadableLockfiles } = readDependencies(contents)
  const onlineDeployments = listOnlineDeployments(environments)

  const { kind, services, unknownSignals, committedEnvFiles, competingLockfiles, unreadableFiles } =
    detect({
      paths,
      contents,
      deployedHosts: [...onlineDeployments.keys()],
    })

  function flagFiles(flag: FlaggedFileKind, files: readonly string[]): FlaggedFile[] {
    return files
      .filter((path) => !looksLikeSecret(path))
      .map((path) => ({
        kind: flag,
        path,
        url: code.fileUrl(repository, { commit, path }, null),
      }))
  }

  function toEvidence(signal: Signal): EvidenceReading[] {
    if (holdsSecret(signal)) return []

    if (signal.file !== null) {
      const url = code.fileUrl(repository, { commit, path: signal.file }, signal.line)

      return [{ ...signal, commit, url }]
    }

    const deployment = onlineDeployments.get(signal.signal)

    return deployment ? [{ ...signal, commit: deployment.commit, url: deployment.address }] : []
  }

  function toReading({ catalogKey, usage, signals }: DetectedService): ServiceReading[] {
    const evidence = signals.flatMap(toEvidence)

    return evidence.length > 0 ? [{ catalogKey, usage, evidence }] : []
  }

  const { audit, supportEnds } = await readSecurity(security, {
    isTruncated,
    isComplete: unreadableLockfiles.length === 0,
    packages,
    runtimes: runtimes.map(({ product, version, file }) => ({
      product,
      version,
      url: code.fileUrl(repository, { commit, path: file }, null),
    })),
  })

  return {
    kind,
    services: services.flatMap(toReading),
    unknownVariables: unknownSignals.flatMap(toEvidence),
    audit,
    supportEnds,
    flaggedFiles: isTruncated
      ? null
      : [
          ...flagFiles('committedEnv', committedEnvFiles),
          ...flagFiles('competingLockfile', competingLockfiles),
        ],
    isCodePartial: isTruncated || unreadableFiles.length > 0 || unreadableLockfiles.length > 0,
  }
}

async function readFailedWorkflows(
  code: CodeReader,
  repository: RepositoryReference,
): Promise<FailedWorkflow[] | null> {
  const workflows = await code.listFailedWorkflows?.(repository)
  if (!workflows) return null

  return workflows
    .filter(({ path }) => !looksLikeSecret(path))
    .map((workflow) => ({ ...workflow, name: detectedText(workflow.name) ?? workflow.path }))
}

export async function readRepository(
  { catalogKey }: Connector,
  { code, security }: RepositorySources,
  repository: RepositoryReference,
): Promise<RepositoryReading> {
  const current = await code.refreshRepository(repository)
  const [commit, environments, failedWorkflows] = await Promise.all([
    code.findLastCommit(current),
    readEnvironments(code, current),
    readFailedWorkflows(code, current),
  ])
  const [{ services, ...codeReading }, unreleased] = await Promise.all([
    commit === null ? EMPTY_CODE : readCode({ code, security }, current, commit, environments),
    readUnreleased(code, current, commit, environments),
  ])

  const pendingFixes = await readPendingFixes({ code, security }, current, {
    commit,
    audit: codeReading.audit,
    environments,
  })

  const repositoryService: ServiceReading = {
    catalogKey,
    usage: 'repository',
    evidence: [
      {
        kind: 'repository',
        signal: current.fullName,
        commit,
        file: null,
        line: null,
        url: code.repositoryUrl(current),
      },
    ],
  }

  return {
    ...current,
    ...codeReading,
    commit,
    services: [repositoryService, ...services],
    environments,
    unreleased,
    pendingFixes,
    failedWorkflows,
  }
}
