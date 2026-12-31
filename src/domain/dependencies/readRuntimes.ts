import { parseJson } from '@src/domain/parseJson'
import type { Runtime, RuntimeProduct } from '@src/domain/supportEnd'
import { z } from 'zod'
import type { InstalledPackage } from './installedPackage'

export type DeclaredRuntime = Omit<Runtime, 'url'>

const MANIFEST = z.object({ engines: z.object({ node: z.string() }) })

const NODE_VERSION_FILE = /(?:^|\/)\.(?:nvmrc|node-version)$/
const SINGLE_MAJOR = /^[v=^~]?(\d+)(?:\.[\dx*]+)*$/i

function describeRuntime(product: RuntimeProduct, declaredVersion: string): DeclaredRuntime[] {
  const version = SINGLE_MAJOR.exec(declaredVersion.trim())?.[1]

  return version === undefined ? [] : [{ product, version }]
}

export function isNodeVersionFile(path: string): boolean {
  return NODE_VERSION_FILE.test(path)
}

export function readNodeVersion(content: string): DeclaredRuntime[] {
  return describeRuntime('nodejs', content)
}

export function readNodeEngine(manifest: string): DeclaredRuntime[] {
  const parsed = MANIFEST.safeParse(parseJson(manifest))

  return parsed.success ? describeRuntime('nodejs', parsed.data.engines.node) : []
}

export function findNextVersions(packages: readonly InstalledPackage[]): DeclaredRuntime[] {
  return packages
    .filter(
      ({ name, dependencyPath, isProduction }) =>
        name === 'next' && dependencyPath.length === 1 && isProduction,
    )
    .flatMap(({ version }) => describeRuntime('nextjs', version.split('-', 1)[0] ?? ''))
}
