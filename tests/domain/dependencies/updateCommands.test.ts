import type { PackageManager } from '@src/domain/dependencies/installedPackage'
import { listUpdateCommands } from '@src/domain/dependencies/updateCommands'
import { expect, it } from 'vitest'

type Fix = readonly [name: string, version: string, fixedVersion: string | null]

it.each<[PackageManager, Fix[], string[]]>([
  ['npm', [['app', '1.0.0', '1.2.0']], ['npm install app@1.2.0']],
  ['pnpm', [['app', '1.0.0', '1.2.0']], ['pnpm update -r app@1.2.0']],
  ['npm', [['app', '1.0.0', '2.0.0']], ['npm install app@2.0.0 !']],
  [
    'npm',
    [
      ['ws', '1.0.0', '1.4.0'],
      ['qs', '0.2.1', '0.2.9'],
    ],
    ['npm update ws qs'],
  ],
  [
    'pnpm',
    [
      ['ws', '1.0.0', '1.4.0'],
      ['ws', '2.0.0', '2.1.0'],
    ],
    ['pnpm update -r ws'],
  ],
  ['npm', [['ws', '0.2.1', '0.3.0']], ['npm install app@latest !']],
  [
    'npm',
    [
      ['app', '1.0.0', '1.2.0'],
      ['ws', '1.0.0', '2.0.0'],
      ['qs', '1.0.0', '1.1.0'],
    ],
    ['npm update qs', 'npm install app@latest !'],
  ],
  [
    'npm',
    [
      ['app', '1.2.0', '1.10.0'],
      ['app', '1.1.0', '1.9.0'],
    ],
    ['npm install app@1.10.0'],
  ],
  [
    'pnpm',
    [
      ['app', '6.0.0', '6.1.0'],
      ['app', '7.0.0', '7.2.0'],
    ],
    ['pnpm update -r app@7.2.0 !'],
  ],
  ['npm', [['ws', '1.0.0', null]], []],
])('%s, fixes %j: %j', (manager, fixes, expected) => {
  const packages = fixes.map(([name, version, fixedVersion]) => ({
    manager,
    name,
    version,
    fixedVersion,
    isProduction: true,
    dependencyPath: ['app', name],
  }))

  const commands = listUpdateCommands('app', packages)

  expect(commands.map(({ text, canBeMajor }) => (canBeMajor ? `${text} !` : text))).toEqual(
    expected,
  )
})

it('keeps the commands of each package manager apart', () => {
  const fix = {
    version: '1.0.0',
    fixedVersion: '1.1.0',
    isProduction: true,
    dependencyPath: ['app'],
  }

  const commands = listUpdateCommands('app', [
    { ...fix, name: 'ws', manager: 'npm' },
    { ...fix, name: 'qs', manager: 'pnpm' },
  ])

  expect(commands.map(({ text }) => text)).toEqual(['npm update ws', 'pnpm update -r qs'])
})
