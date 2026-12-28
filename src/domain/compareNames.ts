type Named = { readonly name: string }

export function compareNames(first: Named, second: Named): number {
  return first.name.localeCompare(second.name)
}
