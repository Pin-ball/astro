import type { ClerkApplication } from './clerk/connectClerk'
import { connectClerk } from './clerk/connectClerk'
import type { Connector } from './contract'
import { connectGithub } from './github/connectGithub'
import { connectGitlab } from './gitlab/connectGitlab'
import { connectNeon } from './neon/connectNeon'
import { connectSupabase } from './supabase/connectSupabase'

export type PlatformTokens = {
  readonly github?: string
  readonly gitlab?: string
  readonly neon?: string
  readonly supabase?: string
  readonly clerk?: readonly ClerkApplication[]
}

export function connectPlatforms(tokens: PlatformTokens): Connector[] {
  const { github, gitlab, neon, supabase, clerk } = tokens

  return [
    ...(github ? [connectGithub(github)] : []),
    ...(gitlab ? [connectGitlab(gitlab)] : []),
    ...(neon ? [connectNeon(neon)] : []),
    ...(supabase ? [connectSupabase(supabase)] : []),
    ...(clerk ? [connectClerk(clerk)] : []),
  ]
}
