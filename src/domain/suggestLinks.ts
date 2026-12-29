import type { ProjectLink } from './project'
import { isProjectSource } from './project'
import type { Usage } from './usage'

const USAGE_HINTS: readonly { readonly pattern: RegExp; readonly usage: Usage }[] = [
  { pattern: /(?:^|_)(?:DATABASE|DB|POSTGRES|PG|MYSQL|MONGO|MONGODB|REDIS)_/, usage: 'database' },
  { pattern: /(?:^|_)(?:AUTH|OAUTH)_/, usage: 'auth' },
  { pattern: /(?:^|_)(?:EMAIL|MAIL|SMTP)_/, usage: 'email' },
  { pattern: /(?:^|_)(?:STORAGE|BUCKET|S3)_/, usage: 'storage' },
  { pattern: /(?:^|_)PAYMENT_/, usage: 'payment' },
]

type Answer = Pick<ProjectLink, 'usage' | 'evidence'>

export function suggestLinks<Suggested extends Answer>(
  variable: string,
  links: readonly Suggested[],
): Suggested[] {
  const hint = USAGE_HINTS.find(({ pattern }) => pattern.test(variable))?.usage
  const answers = links.filter((link) => !isProjectSource(link))
  if (!hint) return answers

  return [
    ...answers.filter(({ usage }) => usage.value === hint),
    ...answers.filter(({ usage }) => usage.value !== hint),
  ]
}
