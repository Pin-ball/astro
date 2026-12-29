import type { ProjectKind } from '@src/domain/projectLook'

type KindRule = {
  readonly kind: ProjectKind
  readonly packages?: RegExp
  readonly path?: RegExp
}

const KIND_RULES: readonly KindRule[] = [
  { kind: 'mobileApp', packages: /^(?:expo|react-native|@capacitor\/core)$/ },
  {
    kind: 'webApp',
    packages: /^(?:vite-plugin-pwa|@vite-pwa\/.+|@serwist\/next|(?:@ducanh2912\/)?next-pwa)$/,
    path: /\.webmanifest$|(?:^|\/)app\/manifest\.(?:[jt]s|json)$/,
  },
  {
    kind: 'website',
    packages: /^(?:next|nuxt|astro|react-dom|vue|svelte|@angular\/core)$/,
    path: /^(?:public\/)?index\.html$/,
  },
  { kind: 'api', packages: /^(?:@nestjs\/core|express|fastify|hono|koa)$/ },
  {
    kind: 'cli',
    packages: /^(?:commander|yargs|@oclif\/core|@clack\/prompts)$/,
    path: /(?:^|\/)cli(?:\/|\.(?:[cm]?[jt]s|py|go|rb|php|rs|sh)$)/,
  },
]

export function detectKind(
  paths: readonly string[],
  packages: readonly string[],
): ProjectKind | null {
  const rule = KIND_RULES.find(
    (candidate) =>
      packages.some((name) => candidate.packages?.test(name)) ||
      paths.some((path) => candidate.path?.test(path)),
  )

  return rule?.kind ?? null
}
