import type { Connector } from './contract'
import { connectGithub } from './github/connectGithub'
import { connectGitlab } from './gitlab/connectGitlab'

export type PlatformTokens = {
  readonly github?: string
  readonly gitlab?: string
}

export function connectPlatforms({ github, gitlab }: PlatformTokens): Connector[] {
  return [...(github ? [connectGithub(github)] : []), ...(gitlab ? [connectGitlab(gitlab)] : [])]
}
