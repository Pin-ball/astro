import { CATALOG } from '@src/domain/catalog'
import { detect } from '@src/domain/detection/detect'
import { listFilesToRead } from '@src/domain/detection/repositoryFiles'
import { SERVICE_SIGNALS } from '@src/domain/detection/serviceSignals'
import { describe, expect, it } from 'vitest'

function detectIn(files: Readonly<Record<string, string>>) {
  return detect({
    paths: Object.keys(files),
    contents: new Map(Object.entries(files)),
    deployedHosts: [],
  })
}

function describeServices(files: Readonly<Record<string, string>>) {
  return detectIn(files).services.map(({ catalogKey, usage, signals }) => ({
    service: `${catalogKey} ${usage}`,
    signals: signals.map(({ signal }) => signal),
  }))
}

describe('detect', () => {
  it('finds Brevo by its variable, without any SDK, and says where', () => {
    const { services } = detectIn({
      'package.json': '{ "dependencies": { "next": "16" } }',
      '.env.example': 'SITE_URL=\nBREVO_API_KEY=\n',
    })

    expect(services).toEqual([
      {
        catalogKey: 'brevo',
        usage: 'email',
        signals: [{ kind: 'variable', signal: 'BREVO_API_KEY', file: '.env.example', line: 2 }],
      },
    ])
  })

  it('reads every package of a monorepo, without its generated folders', () => {
    const manifest =
      '{\n  "scripts": { "stripe": "" },\n  "dependencies": {\n    "stripe": "1"\n  }\n}'

    const [stripe] = detectIn({
      'apps/server/package.json': manifest,
      'apps/client/package.json': '{ "devDependencies": { "@stripe/stripe-js": "1" } }',
      'node_modules/other/package.json': manifest,
    }).services

    expect(stripe?.signals).toEqual([
      { kind: 'package', signal: 'stripe', file: 'apps/server/package.json', line: 4 },
      { kind: 'package', signal: '@stripe/stripe-js', file: 'apps/client/package.json', line: 1 },
    ])
  })

  it('reads the kind of project from its main code, not from its documentation', () => {
    const { kind } = detectIn({
      'package.json': '{ "dependencies": { "@nestjs/core": "11" } }',
      'docs/package.json': '{ "dependencies": { "react-dom": "19" } }',
      '.github/cli/release.sh': '',
    })

    expect(kind).toBe('api')
  })

  it('works from configuration files alone, without an example file', () => {
    expect(describeServices({ 'vercel.json': '', 'web/sentry.server.config.ts': '' })).toEqual([
      { service: 'vercel hosting', signals: ['vercel.json'] },
      { service: 'sentry errorTracking', signals: ['web/sentry.server.config.ts'] },
    ])
  })

  it.each([
    ['AUTH_GITHUB_ID=', ['github auth']],
    ['GITHUB_CLIENT_ID=\nGITHUB_CLIENT_SECRET=', ['github auth']],
    ['GITHUB_TOKEN=', []],
  ])('sees GitHub sign-in in %j', (content, services) => {
    const detection = detectIn({ '.env.example': content })

    expect(detection.services.map(({ catalogKey, usage }) => `${catalogKey} ${usage}`)).toEqual(
      services,
    )
    expect(detection.unknownSignals).toEqual([])
  })

  it('leaves the usage open when no signal settles it', () => {
    expect(describeServices({ '.env.example': 'NEXT_PUBLIC_SUPABASE_URL=' })).toEqual([
      { service: 'supabase null', signals: ['NEXT_PUBLIC_SUPABASE_URL'] },
    ])
  })

  it('makes one link per usage, each with the shared signals', () => {
    expect(
      describeServices({
        '.env.example': 'SUPABASE_URL=\nSUPABASE_DB_URL=',
        'package.json': '{ "dependencies": { "@supabase/ssr": "1" } }',
      }),
    ).toEqual([
      { service: 'supabase database', signals: ['SUPABASE_URL', 'SUPABASE_DB_URL'] },
      { service: 'supabase auth', signals: ['SUPABASE_URL', '@supabase/ssr'] },
    ])
  })

  it('lists unknown accesses, not the secrets of the project itself', () => {
    const { unknownSignals } = detectIn({
      '.env.example':
        'DATABASE_URL=\nCYCLOCITY_CLIENT_KEY=\nVITE_MAPS_API_KEY=\nAUTH_SECRET=\nJWT_SECRET=\nPORT=\nBREVO_API_KEY=',
    })

    expect(unknownSignals.map(({ signal }) => signal)).toEqual([
      'DATABASE_URL',
      'CYCLOCITY_CLIENT_KEY',
      'VITE_MAPS_API_KEY',
    ])
  })

  it('reports files it could not read instead of dropping them', () => {
    const paths = ['package.json', 'web/package.json', '.env.example', 'web/.env.example']
    const contents = new Map([
      ['package.json', '{ broken'],
      ['.env.example', 'KEY=-----BEGIN KEY-----'],
    ])

    const detection = detect({ paths, contents, deployedHosts: [] })

    expect(detection.unreadableFiles).toEqual(paths)
  })

  it('reports a committed .env, and never asks to read it', () => {
    const paths = [
      '.env',
      'web/.env.local',
      '.env.example',
      '.env.local.example',
      '.env.vault',
      '.envrc',
    ]

    expect(detect({ paths, contents: new Map(), deployedHosts: [] }).committedEnvFiles).toEqual([
      '.env',
      'web/.env.local',
    ])
    expect(listFilesToRead(paths)).toEqual(['.env.example', '.env.local.example'])
  })
})

describe('SERVICE_SIGNALS', () => {
  it('covers the whole catalog, with usages each service offers', () => {
    expect(Object.keys(SERVICE_SIGNALS)).toEqual([...CATALOG.keys()])

    for (const [catalogKey, rules] of Object.entries(SERVICE_SIGNALS)) {
      const usages = Object.values(rules).flatMap((kindRules) =>
        kindRules.flatMap(({ usage }) => usage ?? []),
      )
      expect(CATALOG.get(catalogKey)?.usages).toEqual(expect.arrayContaining(usages))
    }
  })
})
