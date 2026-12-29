import { DATE } from '@src/connectors/schemas'
import { z } from 'zod'

export const PROJECT = z.object({
  id: z.number(),
  path_with_namespace: z.string(),
  default_branch: z.string().optional(),
  description: z.string().nullable(),
  archived: z.boolean(),
  forked_from_project: z.looseObject({}).nullish(),
  marked_for_deletion_on: z.string().nullish(),
  last_activity_at: DATE,
})

export const PROJECTS = z.array(PROJECT)

export const PROJECT_FEATURES = z.object({
  repository_access_level: z.string(),
  builds_access_level: z.string(),
  environments_access_level: z.string(),
})

export const PROJECT_CONTENT = z.object({ empty_repo: z.boolean() })

export const COMMIT = z.object({ id: z.string() })

export const COMPARISON = z.object({
  commits: z.array(z.object({ id: z.string(), title: z.string(), created_at: DATE })),
})

export const ENVIRONMENTS = z.array(
  z.object({
    name: z.string(),
    tier: z.string().nullable(),
    external_url: z.string().nullable(),
  }),
)

export const DEPLOYMENTS = z.array(
  z.object({
    sha: z.string(),
    status: z.enum(['created', 'running', 'success', 'failed', 'canceled', 'skipped', 'blocked']),
    created_at: DATE,
  }),
)

export type GitlabProject = z.output<typeof PROJECT>
export type GitlabEnvironment = z.output<typeof ENVIRONMENTS>[number]
export type GitlabDeployment = z.output<typeof DEPLOYMENTS>[number]
