import type { Usage } from './usage'

export type CatalogService = {
  readonly name: string
  readonly usages: readonly Usage[]
}

export const CATALOG: ReadonlyMap<string, CatalogService> = new Map(
  Object.entries<CatalogService>({
    github: { name: 'GitHub', usages: ['repository', 'auth'] },
    gitlab: { name: 'GitLab', usages: ['repository', 'auth'] },
    vercel: { name: 'Vercel', usages: ['hosting'] },
    neon: { name: 'Neon', usages: ['database'] },
    supabase: { name: 'Supabase', usages: ['database', 'auth', 'storage'] },
    brevo: { name: 'Brevo', usages: ['email'] },
    ovh: { name: 'OVH', usages: ['domain'] },
    clerk: { name: 'Clerk', usages: ['auth'] },
    sentry: { name: 'Sentry', usages: ['errorTracking'] },
    resend: { name: 'Resend', usages: ['email'] },
    stripe: { name: 'Stripe', usages: ['payment'] },
    cloudinary: { name: 'Cloudinary', usages: ['storage'] },
    firebase: { name: 'Firebase', usages: ['database', 'auth', 'storage'] },
    posthog: { name: 'PostHog', usages: ['analytics'] },
    upstash: { name: 'Upstash', usages: ['database'] },
  }),
)
