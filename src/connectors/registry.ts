import type { Connector } from './contract'
import { connectGithub } from './github/connectGithub'

export type PlatformTokens = {
  readonly github?: string
}

export function connectPlatforms({ github }: PlatformTokens): Connector[] {
  return github ? [connectGithub(github)] : []
}
