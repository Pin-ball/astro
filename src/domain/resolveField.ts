export type StoredField<Value> = {
  readonly detected: Value | null
  readonly manual: Value | null
}

export type ResolvedField<Value> = {
  readonly value: Value | null
  readonly detected: Value | null
  readonly isCorrected: boolean
}

export function resolveField<Value>(
  detected: Value | null,
  manual: Value | null,
): ResolvedField<Value> {
  return {
    value: manual ?? detected,
    detected,
    isCorrected: detected !== null && manual !== null && manual !== detected,
  }
}

export function manualValue<Value>(
  { detected, manual }: StoredField<Value>,
  submitted: Value | undefined,
): Value | null {
  if (submitted === undefined) return manual

  return submitted === detected ? null : submitted
}

export function manualText(
  field: StoredField<string>,
  submitted: string | undefined,
): string | null {
  const text = submitted?.trim()

  return text === '' ? null : manualValue(field, text)
}

export function newManualText(submitted: string): string | null {
  return manualText({ detected: null, manual: null }, submitted)
}
