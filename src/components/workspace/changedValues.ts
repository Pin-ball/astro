import type { Draft } from './WorkspaceProvider'

export function changedValues<Values extends Draft>(
  initialValues: Values,
  values: Values,
): Partial<Values> {
  const changes: Partial<Values> = {}
  for (const field in values) {
    if (values[field] !== initialValues[field]) changes[field] = values[field]
  }

  return changes
}
