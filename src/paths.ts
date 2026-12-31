export const PATHS = {
  home: '/',
  icon: '/icon.svg',
  welcome: '/welcome',
  signIn: '/sign-in',
  signInCallback: '/api/auth/callback/github',
  scanSteps: (scanId: string) => `/api/scans/${scanId}/steps`,
  toDo: {
    list: '/to-do',
    detail: (id: string) => `/to-do/${id}`,
  },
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
  map: {
    overview: '/map',
    project: (id: string) => `/map/projects/${id}`,
    service: (id: string) => `/map/services/${id}`,
  },
  settings: {
    list: '/settings',
    repositories: '/settings/repositories',
    connectors: '/settings/connectors',
    appearance: '/settings/appearance',
    account: '/settings/account',
  },
}
