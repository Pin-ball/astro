export type Refusal =
  | 'address-invalid'
  | 'link-exists'
  | 'name-invalid'
  | 'name-locked'
  | 'name-missing'
  | 'name-taken'
  | 'not-found'
  | 'project-missing'
  | 'repository-missing'
  | 'secret'
  | 'source-locked'
  | 'text-too-long'
  | 'usage-missing'
  | 'usage-unsupported'

export class RefusalError extends Error {
  readonly refusal: Refusal
  readonly field: string | undefined

  constructor(refusal: Refusal, field?: string) {
    super(`Refused: ${refusal}`)
    this.name = 'RefusalError'
    this.refusal = refusal
    this.field = field
  }
}
