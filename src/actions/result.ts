import type { Refusal } from '@src/domain/refusal'

export type Refused = {
  readonly status: 'refused'
  readonly refusal: Refusal
  readonly field: string | undefined
}

export type ActionResult<Value = void> =
  { readonly status: 'done'; readonly value: Value } | Refused
