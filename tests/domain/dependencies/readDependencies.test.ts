import { readDependencies } from '@src/domain/dependencies/readDependencies'
import { expect, it } from 'vitest'

function npmLockfile(group: 'dependencies' | 'devDependencies', name: string, version: string) {
  return JSON.stringify({
    lockfileVersion: 3,
    packages: { '': { [group]: { [name]: version } }, [`node_modules/${name}`]: { version } },
  })
}

function readRuntimes(files: Record<string, string>) {
  return readDependencies(new Map(Object.entries(files))).runtimes
}

it('merges the lockfiles of a repository, production first', () => {
  const { packages } = readDependencies(
    new Map([
      ['web/package-lock.json', npmLockfile('dependencies', 'ws', '8.0.0')],
      ['tools/package-lock.json', npmLockfile('devDependencies', 'ws', '8.0.0')],
    ]),
  )

  expect(packages).toMatchObject([{ name: 'ws', version: '8.0.0', isProduction: true }])
})

it('tells a missing lockfile from an empty one, and names the unreadable ones', () => {
  const emptyLockfile = JSON.stringify({ lockfileVersion: 3, packages: {} })

  expect(readDependencies(new Map([['package.json', '{}']])).packages).toBeNull()
  expect(readDependencies(new Map([['package-lock.json', emptyLockfile]])).packages).toEqual([])
  expect(readDependencies(new Map([['pnpm-lock.yaml', 'a: b: c']]))).toMatchObject({
    packages: null,
    unreadableFiles: ['pnpm-lock.yaml'],
  })
})

it.each([
  ['.nvmrc', 'v20.11.1\n', '20'],
  ['.node-version', '22', '22'],
  ['package.json', '{"engines":{"node":"^20.9"}}', '20'],
  ['package.json', '{"engines":{"node":"18.x"}}', '18'],
])('reads the Node version of %s holding %s', (file, content, version) => {
  expect(readRuntimes({ [file]: content })).toEqual([{ product: 'nodejs', version, file }])
})

it.each([
  ['.nvmrc', 'lts/*'],
  ['package.json', '{"engines":{"node":">=18"}}'],
  ['package.json', '{"engines":{"node":"18 || 20"}}'],
  ['package.json', 'not json'],
  ['docs/.nvmrc', '18'],
])('does not guess a Node version from %s holding %s', (file, content) => {
  expect(readRuntimes({ [file]: content })).toEqual([])
})

it('reads the installed Next.js version, only when the project declares it', () => {
  const direct = npmLockfile('dependencies', 'next', '14.2.3')
  const file = 'package-lock.json'

  expect(readRuntimes({ [file]: direct })).toEqual([{ product: 'nextjs', version: '14', file }])
  expect(readRuntimes({ [file]: npmLockfile('dependencies', 'react', '19.0.0') })).toEqual([])
})

it.each([
  ['.npmrc', '//npm.corp.example/:_authToken=x\n@corp:registry=https://npm.corp.example'],
  ['.npmrc', 'registry=\n@corp:registry=https://npm.corp.example'],
  ['pnpm-workspace.yaml', 'registries: { "@corp": "https://npm.corp.example/", "@x": }'],
  ['pnpm-workspace.yaml', 'registries: { "@corp": "https://npm.corp.example/" }'],
])('leaves out the scopes that %s sends to a private registry', (file, content) => {
  const lockfile = JSON.stringify({
    lockfileVersion: 3,
    packages: {
      '': { dependencies: { '@corp/secret': '1', '@babel/core': '1' } },
      'node_modules/@corp/secret': { version: '1.0.0' },
      'node_modules/@babel/core': { version: '1.0.0' },
    },
  })
  const publicRegistry = '@babel:registry=https://registry.npmjs.org'

  const { packages } = readDependencies(
    new Map([
      ['package-lock.json', lockfile],
      ['web/.npmrc', publicRegistry],
      [file, content],
    ]),
  )

  expect(packages?.map(({ name }) => name)).toEqual(['@babel/core'])
})

it('reads every Next.js version of a workspace', () => {
  const content = `
lockfileVersion: '9.0'
importers:
  a: { dependencies: { next: { version: 16.0.0 } } }
  b: { dependencies: { next: { version: 14.2.0 } } }
packages:
  next@16.0.0: { resolution: { integrity: sha512-a } }
  next@14.2.0: { resolution: { integrity: sha512-b } }
snapshots: { next@16.0.0: {}, next@14.2.0: {} }
`

  expect(readRuntimes({ 'pnpm-lock.yaml': content })).toMatchObject([
    { version: '16' },
    { version: '14' },
  ])
})

it.each([
  ['pnpm-workspace.yaml', 'registry: https://npm.corp.example/'],
  ['pnpm-workspace.yaml', '<<<<<<< HEAD\npackages: ['],
  ['.npmrc', 'registry = "https://npm.corp.example"'],
])('reads no package when %s may send them all to a private registry', (file, content) => {
  const lockfile = npmLockfile('dependencies', 'ws', '8.0.0')

  const { packages } = readDependencies(
    new Map([
      ['package-lock.json', lockfile],
      [file, content],
    ]),
  )

  expect(packages).toBeNull()
})

it.each(['packages: [apps/*]', ''])('trusts a workspace file without registry: "%s"', (content) => {
  const { packages } = readDependencies(
    new Map([
      ['package-lock.json', npmLockfile('dependencies', 'ws', '8.0.0')],
      ['pnpm-workspace.yaml', content],
    ]),
  )

  expect(packages).toHaveLength(1)
})
