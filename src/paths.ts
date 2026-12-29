export const PATHS = {
  home: '/',
  icon: '/icon.svg',
  welcome: '/welcome',
  signIn: '/sign-in',
  signInCallback: '/api/auth/callback/github',
  scanSteps: (scanId: string) => `/api/scans/${scanId}/steps`,
  projects: {
    list: '/projects',
    new: '/projects/new',
    detail: (id: string) => `/projects/${id}`,
  },
  services: {
    list: '/services',
    new: '/services/new',
    detail: (id: string) => `/services/${id}`,
  },
  settings: {
    list: '/settings',
    repositories: '/settings/repositories',
    appearance: '/settings/appearance',
    account: '/settings/account',
  },
}
