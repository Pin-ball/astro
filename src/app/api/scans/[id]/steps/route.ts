import { isOwner } from '@src/access/requireOwner'
import { readScan } from '@src/db/scans'
import { database } from '@src/db/server'
import type { StepResponse } from '@src/domain/scan'
import { runStep } from '@src/scan/runStep'
import { connectors, security } from '@src/scan/server'

export async function POST(
  _request: Request,
  { params }: RouteContext<'/api/scans/[id]/steps'>,
): Promise<Response> {
  if (!(await isOwner())) return new Response(null, { status: 401 })
  if (!database) return new Response(null, { status: 503 })

  const { id } = await params
  const hasRun = await runStep(database, { connectors, security }, id)
  const scan = await readScan(database, id)
  if (!scan) return new Response(null, { status: 404 })

  return Response.json({ hasRun, scan } satisfies StepResponse)
}
