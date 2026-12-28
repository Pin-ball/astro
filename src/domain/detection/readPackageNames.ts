import { z } from 'zod'
import type { DeclaredName } from './declaredName'
import { keepFirstDeclarations } from './declaredName'

const DEPENDENCIES = z.record(z.string(), z.unknown()).default({})

const MANIFEST = z.object({
  dependencies: DEPENDENCIES,
  devDependencies: DEPENDENCIES,
  optionalDependencies: DEPENDENCIES,
  peerDependencies: DEPENDENCIES,
})

function parseJson(content: string): unknown {
  try {
    return JSON.parse(content)
  } catch {
    return undefined
  }
}

function findLine(lines: readonly string[], field: string, name: string): number | null {
  const fieldIndex = lines.findIndex((line) => line.includes(`"${field}"`))
  const index = lines.findIndex(
    (line, position) => position >= fieldIndex && line.includes(`"${name}"`),
  )

  return index === -1 ? null : index + 1
}

export function readPackageNames(content: string): DeclaredName[] | undefined {
  const manifest = MANIFEST.safeParse(parseJson(content))
  if (!manifest.success) return undefined

  const lines = content.split('\n')
  const declarations = Object.entries(manifest.data).flatMap(([field, dependencies]) =>
    Object.keys(dependencies).map((name) => ({ name, line: findLine(lines, field, name) })),
  )

  return keepFirstDeclarations(declarations)
}
