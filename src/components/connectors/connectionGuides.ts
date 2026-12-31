type ConnectionGuide = {
  readonly tokenPage: string
  readonly permissions: readonly string[]
  readonly variable: string
  readonly isRead: boolean
}

export const CONNECTION_GUIDES = {
  github: {
    tokenPage:
      'https://github.com/settings/personal-access-tokens/new?name=Astro&expires_in=366&actions=read&contents=read&deployments=read&metadata=read',
    permissions: ['Actions', 'Contents', 'Deployments', 'Metadata'],
    variable: 'GITHUB_TOKEN',
    isRead: true,
  },
  gitlab: {
    tokenPage: 'https://gitlab.com/-/user_settings/personal_access_tokens',
    permissions: ['Project', 'Commit', 'Repository', 'Environment', 'Deployment', 'User > Project'],
    variable: 'GITLAB_TOKEN',
    isRead: true,
  },
  neon: {
    tokenPage: 'https://console.neon.tech',
    permissions: [],
    variable: 'NEON_API_KEY',
    isRead: false,
  },
  supabase: {
    tokenPage: 'https://supabase.com/dashboard/account/tokens',
    permissions: [
      'Projects (account-wide)',
      'Organization settings',
      'Usage analytics',
      'Organization Billing And Invoices',
    ],
    variable: 'SUPABASE_ACCESS_TOKEN',
    isRead: false,
  },
  clerk: {
    tokenPage: 'https://dashboard.clerk.com/~/api-keys',
    permissions: [],
    variable: 'CLERK_SECRET_KEYS',
    isRead: false,
  },
} satisfies Record<string, ConnectionGuide>

export type GuidedPlatform = keyof typeof CONNECTION_GUIDES

export function isGuidedPlatform(platform: string): platform is GuidedPlatform {
  return platform in CONNECTION_GUIDES
}

export const GUIDED_PLATFORMS = Object.keys(CONNECTION_GUIDES).filter(isGuidedPlatform)

export const CODE_PLATFORMS: readonly GuidedPlatform[] = ['github', 'gitlab']

export const UPCOMING_PLATFORMS = ['vercel', 'brevo', 'ovh']
