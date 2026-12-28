export type DeclaredName = {
  readonly name: string
  readonly line: number | null
}

export function keepFirstDeclarations(declarations: readonly DeclaredName[]): DeclaredName[] {
  const names = new Set<string>()

  return declarations.filter(({ name }) => {
    const isFirst = !names.has(name)
    names.add(name)

    return isFirst
  })
}
