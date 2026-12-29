import type { CodeReader, Connector, RemoteRepository } from '@src/connectors/contract'
import type { DeployedEnvironment, Deployment, DeploymentWithUrl } from '@src/domain/deployment'
import { deployedAddress } from '@src/domain/detectedText'
import type { DetectedService, Signal } from '@src/domain/detection/detect'
import { detect } from '@src/domain/detection/detect'
import { listFilesToRead } from '@src/domain/detection/repositoryFiles'
import type {
  EvidenceReading,
  RepositoryReading,
  RepositoryReference,
  ServiceReading,
} from '@src/domain/repositoryReading'
import { looksLikeSecret } from '@src/domain/secrets'
import { mapInBatches } from '@src/lib/mapInBatches'
import { readUnreleased } from './readUnreleased'

const FILES_READ_AT_ONCE = 5

type CodeReading = Pick<
  RepositoryReading,
  'kind' | 'services' | 'unknownVariables' | 'isCodePartial'
>

type OnlineDeployment = Deployment & { readonly address: string }

const EMPTY_CODE: CodeReading = {
  kind: null,
  services: [],
  unknownVariables: [],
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
  code: CodeReader,
  repository: RemoteRepository,
  commit: string,
  environments: readonly DeployedEnvironment[],
): Promise<CodeReading> {
  const { paths, isTruncated } = await code.listFiles(repository, commit)
  const contents = await mapInBatches(
    listFilesToRead(paths),
    FILES_READ_AT_ONCE,
    async (path): Promise<[string, string]> => [
      path,
      await code.readFile(repository, { commit, path }),
    ],
  )
  const onlineDeployments = listOnlineDeployments(environments)

  const { kind, services, unknownSignals, unreadableFiles } = detect({
    paths,
    contents: new Map(contents),
    deployedHosts: [...onlineDeployments.keys()],
  })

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

  return {
    kind,
    services: services.flatMap(toReading),
    unknownVariables: unknownSignals.flatMap(toEvidence),
    isCodePartial: isTruncated || unreadableFiles.length > 0,
  }
}

export async function readRepository(
  { catalogKey }: Connector,
  code: CodeReader,
  repository: RepositoryReference,
): Promise<RepositoryReading> {
  const current = await code.refreshRepository(repository)
  const [commit, environments] = await Promise.all([
    code.findLastCommit(current),
    readEnvironments(code, current),
  ])
  const [{ kind, services, unknownVariables, isCodePartial }, unreleased] = await Promise.all([
    commit === null ? EMPTY_CODE : readCode(code, current, commit, environments),
    readUnreleased(code, current, commit, environments),
  ])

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
    commit,
    kind,
    services: [repositoryService, ...services],
    unknownVariables,
    environments,
    unreleased,
    isCodePartial,
  }
}
