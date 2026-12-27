export type Refusal =
  | 'address-invalid'
  | 'link-exists'
  | 'name-invalid'
  | 'name-locked'
  | 'name-missing'
  | 'name-taken'
  | 'not-found'
  | 'project-missing'
  | 'secret'
  | 'usage-unsupported'

export class RefusalError extends Error {
  readonly refusal: Refusal

  constructor(refusal: Refusal) {
    super(`Refused: ${refusal}`)
    this.name = 'RefusalError'
    this.refusal = refusal
  }
}
