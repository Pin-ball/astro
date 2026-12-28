import type { Usage } from '@src/domain/usage'
import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  ChartColumn,
  CreditCard,
  Database,
  GitBranch,
  Globe,
  KeyRound,
  Mail,
  Package,
  Server,
  Shapes,
} from 'lucide-react'

const USAGE_ICONS: Record<Usage, LucideIcon> = {
  repository: GitBranch,
  hosting: Server,
  database: Database,
  auth: KeyRound,
  email: Mail,
  domain: Globe,
  storage: Package,
  payment: CreditCard,
  errorTracking: Activity,
  analytics: ChartColumn,
  other: Shapes,
}

export function UsageIcon({ usage }: { usage: Usage }) {
  const Icon = USAGE_ICONS[usage]
  return <Icon />
}
