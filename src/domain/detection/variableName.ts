const FRAMEWORK_PREFIX = /^(?:NEXT_PUBLIC|NUXT_PUBLIC|EXPO_PUBLIC|REACT_APP|VITE|PUBLIC)_/

const EXTERNAL_ACCESS =
  /(?:_(?:API_KEY|ACCESS_KEY|CLIENT_KEY|SECRET_KEY|TOKEN|SECRET|DSN)|^(?:DATABASE|POSTGRES|MYSQL|MONGO|MONGODB|REDIS)_UR[IL])$/

const OWN_SECRET =
  /^(?:(?:BETTER_|NEXT)?AUTH|SESSION|COOKIE|JWT|CSRF|CRON|ENCRYPTION|REVALIDATE|APP)_(?:SECRET|TOKEN|SECRET_KEY)$/

const PLATFORM_TOKEN = /^(?:GITHUB|GH|GITLAB|GL|CI_JOB)_TOKEN$/

export function withoutFrameworkPrefix(name: string): string {
  return name.replace(FRAMEWORK_PREFIX, '')
}

export function namesExternalAccess(name: string): boolean {
  return EXTERNAL_ACCESS.test(name) && !OWN_SECRET.test(name) && !PLATFORM_TOKEN.test(name)
}
