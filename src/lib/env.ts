export type EnvSource = Record<string, string | undefined>

type EnvField = {
  required: () => string
  optional: (fallback?: string) => string
}

export type EnvReader = {
  string: (key: string) => EnvField
  missing: () => string[]
}

export function toEnvReader(source: EnvSource): EnvReader {
  const missingKeys: string[] = []

  const string = (key: string): EnvField => {
    const value = source[key]?.trim() ?? ''
    return {
      required: () => {
        if (!value) missingKeys.push(key)
        return value
      },
      optional: (fallback = '') => value || fallback,
    }
  }

  return { string, missing: () => [...missingKeys] }
}
