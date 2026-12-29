import type { RepositoryRow } from '@src/domain/repositoryOffer'
import { normalizeText } from '@src/lib/normalizeText'

export function filterRepositories(rows: readonly RepositoryRow[], query: string): RepositoryRow[] {
  const searchedText = normalizeText(query)

  return rows.filter(({ fullName }) => normalizeText(fullName).includes(searchedText))
}
