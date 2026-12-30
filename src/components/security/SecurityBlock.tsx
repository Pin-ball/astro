import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import type { Project } from '@src/domain/project'
import { describeSecurity } from '@src/domain/security'
import { useNow, useTranslations } from 'next-intl'
import { DependencyList } from './DependencyList'
import { SupportRow } from './SupportRow'

export function SecurityBlock({ project }: { project: Project }) {
  const t = useTranslations('Security')
  const now = useNow()
  const { isAudited, production, development, supportAlerts } = describeSecurity(project, now)
  const count = production.length + supportAlerts.length
  const hasDevelopment = development.length > 0

  return (
    <>
      <Block title={t('title')} {...(count > 0 && { count })}>
        {count > 0 && (
          <Card>
            <DependencyList packages={production} />
            {supportAlerts.map((alert) => (
              <SupportRow key={`${alert.product}@${alert.version}`} alert={alert} />
            ))}
          </Card>
        )}
        {!isAudited && <p className="text-muted-foreground not-first:mt-2">{t('notAudited')}</p>}
        {isAudited && count === 0 && (
          <p className="text-muted-foreground">{t(hasDevelopment ? 'safeInProduction' : 'safe')}</p>
        )}
      </Block>
      {hasDevelopment && (
        <Block title={t('development')} count={development.length}>
          <Card>
            <DependencyList packages={development} />
          </Card>
        </Block>
      )}
    </>
  )
}
