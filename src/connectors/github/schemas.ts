import { z } from 'zod'

const DATE = z.iso.datetime({ offset: true }).transform((text) => new Date(text))

export const REPOSITORY = z.object({
  id: z.number(),
  full_name: z.string(),
  default_branch: z.string(),
  description: z.string().nullable(),
  homepage: z.string().nullable(),
  archived: z.boolean(),
  fork: z.boolean(),
  pushed_at: DATE.nullable(),
})

export const REPOSITORIES = z.array(REPOSITORY)

export const COMMIT = z.object({ sha: z.string() })

export const TREE = z.object({
  truncated: z.boolean(),
  tree: z.array(z.object({ path: z.string(), type: z.string(), mode: z.string() })),
})

export const DEPLOYMENTS = z.array(
  z.object({
    id: z.number(),
    sha: z.string(),
    environment: z.string(),
    production_environment: z.boolean().optional(),
    created_at: DATE,
  }),
)

export const DEPLOYMENT_STATUSES = z.array(
  z.object({
    state: z.enum([
      'error',
      'failure',
      'inactive',
      'in_progress',
      'pending',
      'queued',
      'success',
      'waiting',
    ]),
    environment_url: z.string().optional(),
  }),
)

export type GithubRepository = z.output<typeof REPOSITORY>
export type GithubDeployment = z.output<typeof DEPLOYMENTS>[number]
export type GithubDeploymentState = z.output<typeof DEPLOYMENT_STATUSES>[number]['state']
