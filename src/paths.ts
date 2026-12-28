export const PATHS = {
  home: '/',
  icon: '/icon.svg',
  signIn: '/sign-in',
  signInCallback: '/api/auth/callback/github',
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
    appearance: '/settings/appearance',
  },
}
