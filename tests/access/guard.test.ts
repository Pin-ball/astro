import type { Access } from '@src/access/createAccess'
import { createAccess } from '@src/access/createAccess'
import { createGuard } from '@src/access/createGuard'
import type { AccessSettings } from '@src/config/readAccessConfig'
import { PATHS } from '@src/paths'
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const APP_URL = 'http://127.0.0.1:3000'
const ACCESS_TOKEN = 'token-from-github'
const DAY_MS = 24 * 60 * 60 * 1000
const SETTINGS: AccessSettings = {
  appUrl: APP_URL,
  secret: 'k3Jw9xQ2vT7mZ5pL8sB1nR4yC6dF0gHa',
  clientId: 'client',
  clientSecret: 'client-secret',
  ownerId: '42',
}

class Browser {
  readonly #cookies = new Map<string, string>()

  get headers(): Headers {
    const cookie = [...this.#cookies].map(([name, value]) => `${name}=${value}`).join('; ')
    return new Headers({ cookie, origin: APP_URL })
  }

  get cookieNames(): string[] {
    return [...this.#cookies.keys()]
  }

  store(headers: Headers): void {
    for (const cookie of headers.getSetCookie()) {
      const [pair = ''] = cookie.split(';')
      const separator = pair.indexOf('=')
      const name = pair.slice(0, separator)
      if (/max-age=0/i.test(cookie)) this.#cookies.delete(name)
      else this.#cookies.set(name, pair.slice(separator + 1))
    }
  }
}

function answerAsGitHub(profileId: number): void {
  vi.stubGlobal('fetch', async (input: string | URL | Request) => {
    const url = input instanceof Request ? input.url : String(input)
    if (url.endsWith('/access_token')) {
      return Response.json({ access_token: ACCESS_TOKEN, token_type: 'bearer' })
    }
    if (url.endsWith('/user')) {
      return Response.json({ id: profileId, login: 'someone', name: 'Some One' })
    }
    return Response.json({ message: 'Not Found' }, { status: 404 })
  })
}

async function signIn(access: Access, profileId: number) {
  answerAsGitHub(profileId)
  const browser = new Browser()
  const { url, headers } = await access.startSignIn(browser.headers)
  browser.store(headers)

  const state = new URL(url).searchParams.get('state') ?? ''
  const callback = `${APP_URL}${PATHS.signInCallback}?code=code&state=${state}`
  const response = await access.finishSignIn(new Request(callback, { headers: browser.headers }))
  browser.store(response.headers)

  return { browser, location: response.headers.get('location') }
}

function visit(access: Access | undefined, path: string, browser = new Browser(), method = 'GET') {
  const request = new NextRequest(`${APP_URL}${path}`, { method, headers: browser.headers })
  return createGuard(access, false)(request)
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('without a session', () => {
  it.each(['/', '/projects', '/api/anything', '/sign-in/other', '/_next/image'])(
    'sends %s to the sign-in page',
    async (path) => {
      const response = await visit(createAccess(SETTINGS), path)

      expect(response.status).toBe(307)
      expect(new URL(response.headers.get('location') ?? '').pathname).toBe('/sign-in')
    },
  )

  it('refuses a server action', async () => {
    expect((await visit(createAccess(SETTINGS), '/', undefined, 'POST')).status).toBe(401)
  })

  it.each(['/sign-in', '/icon.svg', PATHS.signInCallback])('opens %s', async (path) => {
    expect((await visit(createAccess(SETTINGS), path)).status).toBe(200)
  })

  it('allows only the scripts of the current response', async () => {
    const policies = await Promise.all(
      [1, 2].map(async () => {
        const response = await visit(createAccess(SETTINGS), '/sign-in')
        return response.headers.get('content-security-policy')
      }),
    )

    expect(policies[0]).toMatch(/script-src 'self' 'nonce-[\w-]+' 'strict-dynamic';/)
    expect(policies[0]).not.toBe(policies[1])
  })

  it('stays closed when access is not configured', async () => {
    expect((await visit(undefined, '/')).status).toBe(307)
  })
})

describe('sign-in', () => {
  it('asks GitHub for no permission', async () => {
    const { url } = await createAccess(SETTINGS).startSignIn(new Browser().headers)

    expect(new URL(url).searchParams.get('scope') ?? '').toBe('')
  })

  it('lets the owner in, on every server instance', async () => {
    const { browser, location } = await signIn(createAccess(SETTINGS), 42)

    expect(location).toBe('/')
    expect((await visit(createAccess(SETTINGS), '/', browser)).status).toBe(200)
  })

  it('refuses another GitHub account', async () => {
    const access = createAccess(SETTINGS)

    const { browser, location } = await signIn(access, 43)

    expect(location).toContain('/sign-in?error=not_owner')
    expect((await visit(access, '/', browser)).status).toBe(307)
  })

  it('does not keep the GitHub token', async () => {
    const { browser } = await signIn(createAccess(SETTINGS), 42)

    expect(browser.cookieNames.toSorted()).toEqual([
      'better-auth.session_data',
      'better-auth.session_token',
    ])
  })
})

describe('session', () => {
  it('knows the account, when it signed in and when it must sign in again', async () => {
    const access = createAccess(SETTINGS)
    const signedInAt = new Date('2026-12-01T10:00:00Z')
    vi.setSystemTime(signedInAt)
    const { browser } = await signIn(access, 42)

    vi.setSystemTime(signedInAt.getTime() + 2 * DAY_MS)
    browser.store((await visit(access, '/', browser)).headers)
    const { owner } = await access.checkSession(browser.headers)

    expect(owner).toEqual({
      name: 'Some One',
      login: 'someone',
      signedInAt,
      expiresAt: new Date(signedInAt.getTime() + 90 * DAY_MS),
    })
  })

  it.each([
    ['secret', { ...SETTINGS, secret: 'Z8qP1wE6rT3yU9iO2aS5dF7gH4jK0lXc' }],
    ['owner', { ...SETTINGS, ownerId: '43' }],
  ])('ends when the %s changes', async (_, changedSettings) => {
    const { browser } = await signIn(createAccess(SETTINGS), 42)

    expect((await visit(createAccess(changedSettings), '/', browser)).status).toBe(307)
  })

  it('ends at sign-out', async () => {
    const access = createAccess(SETTINGS)
    const { browser } = await signIn(access, 42)

    browser.store(await access.signOut(browser.headers))

    expect((await visit(access, '/', browser)).status).toBe(307)
  })

  it('ends after 30 days without a visit', async () => {
    const access = createAccess(SETTINGS)
    const { browser } = await signIn(access, 42)

    vi.setSystemTime(Date.now() + 31 * DAY_MS)

    expect((await visit(access, '/', browser)).status).toBe(307)
  })

  it('is not renewed by an action, which may be a sign-out', async () => {
    const access = createAccess(SETTINGS)
    const { browser } = await signIn(access, 42)

    vi.setSystemTime(Date.now() + 2 * DAY_MS)

    expect((await visit(access, '/', browser)).headers.getSetCookie()).not.toEqual([])
    expect((await visit(access, '/', browser, 'POST')).headers.getSetCookie()).toEqual([])
  })

  it('is renewed by visits, up to 90 days', async () => {
    const access = createAccess(SETTINGS)
    const { browser } = await signIn(access, 42)
    const statuses: number[] = []

    for (let visitNumber = 0; visitNumber < 4; visitNumber += 1) {
      vi.setSystemTime(Date.now() + 25 * DAY_MS)
      const response = await visit(access, '/', browser)
      browser.store(response.headers)
      statuses.push(response.status)
    }

    expect(statuses).toEqual([200, 200, 200, 307])
  })
})
