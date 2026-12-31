import { isLockfile, readLockfile } from '@src/domain/dependencies/readLockfile'
import { describe, expect, it } from 'vitest'

const REGISTRY = 'https://registry.npmjs.org'

function npmLockfile(packages: Record<string, unknown>, lockfileVersion = 3): string {
  return JSON.stringify({ lockfileVersion, packages })
}

describe('npm lockfile', () => {
  it('follows nested packages and keeps the shortest path', () => {
    const content = npmLockfile({
      '': { dependencies: { app: '1' }, devDependencies: { tool: '1' } },
      'node_modules/app': { version: '1.0.0', dependencies: { shared: '1' } },
      'node_modules/app/node_modules/shared': { version: '1.2.0' },
      'node_modules/shared': { version: '2.0.0' },
      'node_modules/tool': { version: '3.0.0', dependencies: { shared: '2', app: '1' } },
    })

    expect(readLockfile('package-lock.json', content)).toEqual([
      {
        manager: 'npm',
        name: 'app',
        version: '1.0.0',
        isProduction: true,
        dependencyPath: ['app'],
      },
      {
        manager: 'npm',
        name: 'shared',
        version: '1.2.0',
        isProduction: true,
        dependencyPath: ['app', 'shared'],
      },
      {
        manager: 'npm',
        name: 'tool',
        version: '3.0.0',
        isProduction: false,
        dependencyPath: ['tool'],
      },
      {
        manager: 'npm',
        name: 'shared',
        version: '2.0.0',
        isProduction: false,
        dependencyPath: ['tool', 'shared'],
      },
    ])
  })

  it('leaves an optional peer in development', () => {
    const content = npmLockfile({
      '': { dependencies: { app: '1' }, devDependencies: { types: '1' } },
      'node_modules/app': {
        version: '1.0.0',
        peerDependencies: { types: '1' },
        peerDependenciesMeta: { types: { optional: true } },
      },
      'node_modules/types': { version: '1.0.0' },
    })

    expect(readLockfile('package-lock.json', content)).toMatchObject([
      { name: 'app', isProduction: true },
      { name: 'types', isProduction: false },
    ])
  })

  it('reads a workspace that only depends on itself', () => {
    const content = npmLockfile({
      '': { workspaces: ['a', 'b'] },
      a: { version: '1.0.0', dependencies: { b: '1' } },
      b: { version: '1.0.0' },
      'node_modules/b': { resolved: 'b', link: true },
    })

    expect(readLockfile('package-lock.json', content)).toEqual([])
  })

  it('reads the workspaces without naming them or private packages', () => {
    const content = npmLockfile({
      '': { workspaces: ['apps/*'] },
      'apps/web': { version: '1.0.0', dependencies: { api: '1', '@corp/secret': '1' } },
      'node_modules/web': { resolved: 'apps/web', link: true },
      'node_modules/api': { version: '1.0.0', resolved: `${REGISTRY}/api/-/api-1.0.0.tgz` },
      'node_modules/@corp/secret': { version: '1.0.0', resolved: 'https://npm.corp.example/s.tgz' },
    })

    expect(readLockfile('package-lock.json', content)?.map(({ name }) => name)).toEqual(['api'])
  })
})

describe('pnpm lockfile', () => {
  it('reads the last document, its aliases and its peers', () => {
    const content = `
lockfileVersion: '9.0'
importers:
  .:
    configDependencies: {}
---
lockfileVersion: '9.0'
importers:
  .:
    dependencies:
      '@scope/app': { specifier: ^1.0.0, version: 1.0.0(react@19.0.0) }
      local: { specifier: 'workspace:*', version: link:packages/local }
    devDependencies:
      types: { specifier: ^1.0.0, version: 1.0.0 }
packages:
  '@scope/app@1.0.0':
    resolution: { integrity: sha512-a }
    peerDependenciesMeta: { types: { optional: true } }
  real@2.0.0: { resolution: { integrity: sha512-b } }
  types@1.0.0: { resolution: { integrity: sha512-c } }
  private@1.0.0: { resolution: { integrity: sha512-d, tarball: 'https://npm.corp.example/p.tgz' } }
snapshots:
  '@scope/app@1.0.0(react@19.0.0)':
    dependencies: { alias: real@2.0.0, types: 1.0.0, private: 1.0.0 }
  real@2.0.0: {}
  types@1.0.0: {}
  private@1.0.0: {}
`

    expect(readLockfile('pnpm-lock.yaml', content)).toEqual([
      {
        manager: 'pnpm',
        name: '@scope/app',
        version: '1.0.0',
        isProduction: true,
        dependencyPath: ['@scope/app'],
      },
      {
        manager: 'pnpm',
        name: 'real',
        version: '2.0.0',
        isProduction: true,
        dependencyPath: ['@scope/app', 'real'],
      },
      {
        manager: 'pnpm',
        name: 'types',
        version: '1.0.0',
        isProduction: false,
        dependencyPath: ['types'],
      },
    ])
  })
})

it.each([
  ['package-lock.json', 'not json'],
  ['package-lock.json', npmLockfile({}, 1)],
  ['pnpm-lock.yaml', "lockfileVersion: '6.0'"],
  ['pnpm-lock.yaml', 'a: b: c'],
  ['pnpm-lock.yaml', "lockfileVersion: '9.0'\nimporters: {}\n<<<<<<< HEAD\nsnapshots: {}"],
  [
    'package-lock.json',
    npmLockfile({
      '': { dependencies: { ws: '1' } },
      'node_modules/ws': { version: '1.0.0', resolved: 'https://npm.corp.example/ws.tgz' },
    }),
  ],
])('cannot read %s holding %s', (path, content) => {
  expect(readLockfile(path, content)).toBeUndefined()
})

it('knows the lockfiles it reads', () => {
  const paths = ['cli/package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'package.json']

  expect(paths.filter(isLockfile)).toEqual(['cli/package-lock.json', 'pnpm-lock.yaml'])
})
