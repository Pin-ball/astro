const PUBLIC_REGISTRY = 'https://registry.npmjs.org/'

export function isPublicTarball(address: string | undefined): boolean {
  return address === undefined || address.startsWith(PUBLIC_REGISTRY)
}
