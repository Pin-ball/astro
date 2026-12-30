import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { StatusRow } from '@src/components/detail/StatusRow'
import type { Project } from '@src/domain/project'
import { describeSecurity, groupByDependency } from '@src/domain/security'
import { ShieldCheck, ShieldQuestionMark } from 'lucide-react'
import { useNow, useTranslations } from 'next-intl'
import { DependencyList } from './DependencyList'
import { SupportRow } from './SupportRow'

export function SecurityBlock({ project }: { project: Project }) {
  const t = useTranslations('Security')
  const now = useNow()
  const { isAudited, supportAlerts, ...packages } = describeSecurity(project, now)
  const production = groupByDependency(packages.production)
  const development = groupByDependency(packages.development)
  const count = production.length + supportAlerts.length
  const hasDevelopment = development.length > 0

  return (
    <>
      <Block title={t('title')} {...(count > 0 && { count })}>
        <Card>
          <DependencyList alerts={production} />
          {supportAlerts.map((alert) => (
            <SupportRow key={`${alert.product}@${alert.version}`} alert={alert} />
          ))}
          {!isAudited && <StatusRow icon={<ShieldQuestionMark />}>{t('notAudited')}</StatusRow>}
          {isAudited && count === 0 && (
            <StatusRow icon={<ShieldCheck />} color="var(--success)">
              {t(hasDevelopment ? 'safeInProduction' : 'safe')}
            </StatusRow>
          )}
        </Card>
      </Block>
      {hasDevelopment && (
        <Block title={t('development')} count={development.length}>
          <Card>
            <DependencyList alerts={development} />
          </Card>
        </Block>
      )}
    </>
  )
}
