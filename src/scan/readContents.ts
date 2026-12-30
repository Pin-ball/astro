import type { CodeReader } from '@src/connectors/contract'
import type { RepositoryReference } from '@src/domain/repositoryReading'
import { mapInBatches } from '@src/lib/mapInBatches'

const FILES_READ_AT_ONCE = 5

export async function readContents(
  code: CodeReader,
  repository: RepositoryReference,
  commit: string,
  paths: readonly string[],
): Promise<Map<string, string>> {
  return new Map(
    await mapInBatches(
      paths,
      FILES_READ_AT_ONCE,
      async (path): Promise<[string, string]> => [
        path,
        await code.readFile(repository, { commit, path }),
      ],
    ),
  )
}
