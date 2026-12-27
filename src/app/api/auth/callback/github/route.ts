import { access } from '@src/access/server'

export async function GET(request: Request): Promise<Response> {
  return access ? access.finishSignIn(request) : new Response(null, { status: 503 })
}
