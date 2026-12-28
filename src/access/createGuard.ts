import { PATHS } from '@src/paths'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { contentSecurityPolicy } from './contentSecurityPolicy'
import type { Access } from './createAccess'

type Guard = (request: NextRequest) => Promise<NextResponse>

const CSP_HEADER = 'Content-Security-Policy'
const READ_METHODS = ['GET', 'HEAD']

const PUBLIC_PATHS: readonly string[] = [PATHS.signIn, PATHS.signInCallback, PATHS.icon]

function isRead(request: NextRequest): boolean {
  return READ_METHODS.includes(request.method)
}

function refuse(request: NextRequest): NextResponse {
  if (!isRead(request)) return new NextResponse(null, { status: 401 })

  return NextResponse.redirect(new URL(PATHS.signIn, request.nextUrl))
}

function accept(request: NextRequest, isDevelopment: boolean): NextResponse {
  const policy = contentSecurityPolicy(crypto.randomUUID(), isDevelopment)
  const headers = new Headers(request.headers)
  headers.set(CSP_HEADER, policy)

  const response = NextResponse.next({ request: { headers } })
  response.headers.set(CSP_HEADER, policy)

  return response
}

export function createGuard(access: Access | undefined, isDevelopment: boolean): Guard {
  return async (request) => {
    if (PUBLIC_PATHS.includes(request.nextUrl.pathname)) return accept(request, isDevelopment)

    const session = await access?.checkSession(request.headers)
    if (!session?.isOwner) return refuse(request)

    const response = accept(request, isDevelopment)
    if (!isRead(request)) return response

    for (const cookie of session.renewedCookies) response.headers.append('Set-Cookie', cookie)

    return response
  }
}
