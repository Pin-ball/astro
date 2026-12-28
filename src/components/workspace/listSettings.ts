export type ListSettings = {
  readonly query: string
  readonly filters: Readonly<Record<string, readonly string[]>>
  readonly sort: string | undefined
}

export const INITIAL_LIST_SETTINGS: ListSettings = { query: '', filters: {}, sort: undefined }
