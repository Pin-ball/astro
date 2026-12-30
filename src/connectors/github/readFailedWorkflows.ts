import { ConnectorError } from '@src/connectors/ConnectorError'
import type { RequestAccess } from '@src/connectors/request'
import { requestJson } from '@src/connectors/request'
import type { FailedWorkflow } from '@src/domain/repositoryHealth'
import { mapInBatches } from '@src/lib/mapInBatches'
import type { WorkflowRun } from './schemas'
import { WORKFLOW_RUNS, WORKFLOWS } from './schemas'

const FAILURES = ['failure', 'startup_failure', 'timed_out']
const VERDICTS = [...FAILURES, 'success']
const PAGE_SIZE = 100
const CONCURRENT_REQUESTS = 4

function findVerdict(runs: readonly WorkflowRun[], workflowId: number): WorkflowRun | undefined {
  return runs
    .filter(
      ({ workflow_id, event, conclusion }) =>
        workflow_id === workflowId &&
        event !== 'pull_request' &&
        conclusion !== null &&
        VERDICTS.includes(conclusion),
    )
    .toSorted((first, second) => second.created_at.getTime() - first.created_at.getTime())[0]
}

export async function readFailedWorkflows(
  actionsUrl: URL,
  access: RequestAccess,
  branch: string,
): Promise<FailedWorkflow[] | null> {
  async function readRuns(parentUrl: string): Promise<WorkflowRun[]> {
    const url = new URL(`${parentUrl}/runs`)
    url.search = new URLSearchParams({
      branch,
      exclude_pull_requests: 'true',
      per_page: String(PAGE_SIZE),
    }).toString()

    return (await requestJson(url, access, WORKFLOW_RUNS)).workflow_runs
  }

  try {
    const [{ workflows }, latestRuns] = await Promise.all([
      requestJson(new URL(`${actionsUrl}/workflows?per_page=${PAGE_SIZE}`), access, WORKFLOWS),
      readRuns(actionsUrl.href),
    ])
    const hasOlderRuns = latestRuns.length === PAGE_SIZE
    const activeWorkflows = workflows.filter(({ state }) => state === 'active')

    const failures = await mapInBatches(
      activeWorkflows,
      CONCURRENT_REQUESTS,
      async ({ id, path, name }) => {
        const verdict =
          findVerdict(latestRuns, id) ??
          (hasOlderRuns
            ? findVerdict(await readRuns(`${actionsUrl}/workflows/${id}`), id)
            : undefined)

        return verdict?.conclusion && FAILURES.includes(verdict.conclusion)
          ? [{ path, name, url: verdict.html_url, failedAt: verdict.created_at }]
          : []
      },
    )

    return failures.flat()
  } catch (error) {
    if (error instanceof ConnectorError && error.failure === 'forbidden') return null

    throw error
  }
}
