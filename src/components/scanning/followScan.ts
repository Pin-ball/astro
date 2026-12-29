import type { Scan, StepResponse } from '@src/domain/scan'
import { PATHS } from '@src/paths'

type Follower = {
  readonly signal: AbortSignal
  readonly onProgress: (scan: Scan) => void
}

const STEPS_AT_ONCE = 4
const RETRY_DELAY_MS = 2_000

async function requestStep(scanId: string, signal: AbortSignal): Promise<StepResponse> {
  const response = await fetch(PATHS.scanSteps(scanId), { method: 'POST', signal })
  if (!response.ok) throw new Error(`Scan step answered ${response.status}`)

  return response.json()
}

export async function followScan(scanId: string, { signal, onProgress }: Follower): Promise<Scan> {
  async function runSteps(): Promise<Scan> {
    for (;;) {
      const { hasRun, scan } = await requestStep(scanId, signal)
      signal.throwIfAborted()
      onProgress(scan)
      if (scan.finishedAt !== null) return scan

      if (!hasRun) await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
      signal.throwIfAborted()
    }
  }

  return Promise.race(Array.from({ length: STEPS_AT_ONCE }, runSteps))
}
