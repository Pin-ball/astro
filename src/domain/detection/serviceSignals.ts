import type { EvidenceKind } from '@src/domain/project'
import type { Usage } from '@src/domain/usage'

type SignalRule = {
  readonly pattern: RegExp
  readonly usage?: Usage
}

export type ServiceSignals = Readonly<Partial<Record<EvidenceKind, readonly SignalRule[]>>>

export const SERVICE_SIGNALS: Readonly<Record<string, ServiceSignals>> = {
  github: {
    variable: [{ pattern: /^(?:AUTH_GITHUB_|GITHUB_CLIENT_(?:ID|SECRET)$)/, usage: 'auth' }],
  },
  gitlab: {
    variable: [{ pattern: /^(?:AUTH_GITLAB_|GITLAB_CLIENT_(?:ID|SECRET)$)/, usage: 'auth' }],
  },
  vercel: {
    package: [
      {
        pattern: /^(?:vercel|@vercel\/(?:analytics|config|edge-config|functions|speed-insights))$/,
      },
    ],
    variable: [{ pattern: /^VERCEL_/ }],
    file: [{ pattern: /(?:^|\/)vercel\.(?:json|[cm]?[jt]s)$/ }],
    deployment: [{ pattern: /\.vercel\.app$/ }],
  },
  neon: {
    package: [{ pattern: /^@neon(?:database)?\// }],
    variable: [{ pattern: /^NEON_/ }],
    file: [{ pattern: /(?:^|\/)neon\.ts$/ }],
  },
  supabase: {
    package: [
      { pattern: /^@supabase\/(?:ssr$|auth-)/, usage: 'auth' },
      { pattern: /^@supabase\/storage-js$/, usage: 'storage' },
      { pattern: /^@supabase\/postgrest-js$/, usage: 'database' },
      { pattern: /^(?:supabase$|@supabase\/)/ },
    ],
    variable: [
      { pattern: /^SUPABASE_(?:DB|DATABASE)_/, usage: 'database' },
      { pattern: /^SUPABASE_(?:STORAGE|BUCKET)(?:_|$)/, usage: 'storage' },
      { pattern: /^SUPABASE_/ },
    ],
    file: [{ pattern: /(?:^|\/)supabase\/config\.toml$/ }],
  },
  brevo: {
    package: [{ pattern: /^(?:@getbrevo\/|sib-api-v3-)/ }],
    variable: [{ pattern: /^(?:BREVO|SENDINBLUE)_/ }],
  },
  ovh: {
    package: [{ pattern: /^(?:ovh$|@ovhcloud\/)/ }],
    variable: [{ pattern: /^OVH_/ }],
  },
  clerk: {
    package: [{ pattern: /^@clerk\// }],
    variable: [{ pattern: /^CLERK_/ }],
  },
  sentry: {
    package: [{ pattern: /^@sentry\// }],
    variable: [{ pattern: /^SENTRY_/ }],
    file: [{ pattern: /(?:^|\/)(?:sentry\.\w+\.config\.[cm]?[jt]s|\.sentryclirc)$/ }],
  },
  resend: {
    package: [{ pattern: /^resend$/ }],
    variable: [{ pattern: /^RESEND_/ }],
  },
  stripe: {
    package: [{ pattern: /^(?:stripe$|@stripe\/)/ }],
    variable: [{ pattern: /^STRIPE_/ }],
  },
  cloudinary: {
    package: [{ pattern: /^(?:(?:next-)?cloudinary$|@cloudinary\/)/ }],
    variable: [{ pattern: /^CLOUDINARY_/ }],
  },
  firebase: {
    package: [
      { pattern: /^@firebase\/auth$/, usage: 'auth' },
      { pattern: /^@(?:firebase|google-cloud)\/firestore$/, usage: 'database' },
      { pattern: /^@firebase\/storage$/, usage: 'storage' },
      { pattern: /^(?:firebase(?:-admin|-tools)?$|@firebase\/)/ },
    ],
    variable: [
      { pattern: /^FIREBASE_AUTH_/, usage: 'auth' },
      { pattern: /^FIREBASE_DATABASE_/, usage: 'database' },
      { pattern: /^FIREBASE_STORAGE_/, usage: 'storage' },
      { pattern: /^FIREBASE_/ },
    ],
    file: [
      { pattern: /(?:^|\/)firestore\.rules$/, usage: 'database' },
      { pattern: /(?:^|\/)storage\.rules$/, usage: 'storage' },
      { pattern: /(?:^|\/)(?:firebase\.json|\.firebaserc)$/ },
    ],
  },
  posthog: {
    package: [{ pattern: /^(?:posthog-|@posthog\/)/ }],
    variable: [{ pattern: /^POSTHOG_/ }],
  },
  upstash: {
    package: [{ pattern: /^@upstash\// }],
    variable: [{ pattern: /^UPSTASH_/ }],
  },
}
