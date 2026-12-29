import type { AccessSettings } from '@src/config/readAccessConfig'
import { PATHS } from '@src/paths'
import type { BetterAuthPlugin } from 'better-auth'
import { betterAuth } from 'better-auth'
import { nextCookies } from 'better-auth/next-js'

export type Owner = {
  readonly name: string
  readonly login: string | null
  readonly signedInAt: Date
  readonly expiresAt: Date
}

type SessionCheck = {
  readonly owner: Owner | null
  readonly renewedCookies: readonly string[]
}

type SignInStart = {
  readonly url: string
  readonly headers: Headers
}

export type Access = {
  readonly checkSession: (headers: Headers) => Promise<SessionCheck>
  readonly startSignIn: (headers: Headers) => Promise<SignInStart>
  readonly finishSignIn: (request: Request) => Promise<Response>
  readonly signOut: (headers: Headers) => Promise<Headers>
}

const DAY_S = 24 * 60 * 60
const IDLE_LIFETIME_S = 30 * DAY_S
const MAX_LIFETIME_S = 90 * DAY_S

function createAuth(
  { appUrl, secret, clientId, clientSecret, ownerId }: AccessSettings,
  plugins: BetterAuthPlugin[] = [],
) {
  return betterAuth({
    baseURL: appUrl,
    secret,
    onAPIError: { errorURL: `${appUrl}${PATHS.signIn}` },
    socialProviders: {
      github: {
        clientId,
        clientSecret,
        disableDefaultScope: true,
        mapProfileToUser: ({ id, login }) => ({
          email: `${id}@users.noreply.github.com`,
          githubId: String(id),
          githubLogin: login,
        }),
      },
    },
    user: {
      additionalFields: {
        githubId: { type: 'string', required: true },
        githubLogin: { type: 'string', required: false },
      },
      validateUserInfo: ({ source }) => {
        const isOwner = String(source.oauth?.profile?.['id']) === ownerId
        return isOwner ? undefined : { error: 'not_owner' }
      },
    },
    account: { storeAccountCookie: false },
    session: {
      expiresIn: MAX_LIFETIME_S,
      cookieCache: {
        enabled: true,
        strategy: 'jwe',
        maxAge: IDLE_LIFETIME_S,
        refreshCache: { updateAge: IDLE_LIFETIME_S - DAY_S },
      },
    },
    plugins,
  })
}

function finishSignInWithoutMemory(settings: AccessSettings, request: Request): Promise<Response> {
  return createAuth(settings).handler(request)
}

export function createAccess(settings: AccessSettings): Access {
  const sessionReader = createAuth(settings)
  const cookieWriter = createAuth(settings, [nextCookies()])

  return {
    checkSession: async (headers) => {
      const { response, headers: responseHeaders } = await sessionReader.api.getSession({
        headers,
        returnHeaders: true,
      })
      const isOwner = response?.user.githubId === settings.ownerId

      return {
        owner:
          response && isOwner
            ? {
                name: response.user.name,
                login: response.user.githubLogin ?? null,
                signedInAt: response.session.createdAt,
                expiresAt: response.session.expiresAt,
              }
            : null,
        renewedCookies: responseHeaders.getSetCookie(),
      }
    },
    startSignIn: async (headers) => {
      const { response, headers: responseHeaders } = await cookieWriter.api.signInSocial({
        headers,
        returnHeaders: true,
        body: { provider: 'github', callbackURL: PATHS.home, errorCallbackURL: PATHS.signIn },
      })
      if (!response.url) throw new Error('GitHub sign-in returned no address')

      return { url: response.url, headers: responseHeaders }
    },
    finishSignIn: (request) => finishSignInWithoutMemory(settings, request),
    signOut: async (headers) => {
      const { headers: responseHeaders } = await cookieWriter.api.signOut({
        headers,
        returnHeaders: true,
      })

      return responseHeaders
    },
  }
}
