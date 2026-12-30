import { DATE, TREE_ENTRIES } from '@src/connectors/schemas'
import { z } from 'zod'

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

export const COMPARISON = z.object({
  ahead_by: z.number(),
  commits: z.array(
    z.object({
      sha: z.string(),
      commit: z.object({ message: z.string(), committer: z.object({ date: DATE }) }),
    }),
  ),
})

export const TREE = z.object({
  truncated: z.boolean(),
  tree: TREE_ENTRIES,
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

export const WORKFLOWS = z.object({
  workflows: z.array(
    z.object({ id: z.number(), name: z.string(), path: z.string(), state: z.string() }),
  ),
})

export const WORKFLOW_RUNS = z.object({
  workflow_runs: z.array(
    z.object({
      workflow_id: z.number(),
      event: z.string(),
      conclusion: z.string().nullable(),
      html_url: z.string(),
      created_at: DATE,
    }),
  ),
})

export type GithubRepository = z.output<typeof REPOSITORY>
export type GithubDeployment = z.output<typeof DEPLOYMENTS>[number]
export type GithubDeploymentState = z.output<typeof DEPLOYMENT_STATUSES>[number]['state']
export type WorkflowRun = z.output<typeof WORKFLOW_RUNS>['workflow_runs'][number]
