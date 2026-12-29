import { editLink } from '@src/actions/links'
import { CardRow } from '@src/components/detail/CardRow'
import { RevertButton } from '@src/components/forms/RevertButton'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { Tag } from '@src/components/ui/Tag'
import type { ProjectLink } from '@src/domain/project'
import { cn } from '@src/lib/cn'
import { PATHS } from '@src/paths'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { LinkEvidence } from './LinkEvidence'

type LinkRowProps = {
  readonly link: ProjectLink
  readonly actions: ReactNode
}

export function LinkRow({ link, actions }: LinkRowProps) {
  const t = useTranslations()
  const { id, service, usage, resource, environment, isRejected, isMissing } = link

  return (
    <CardRow>
      <div className={cn('flex min-w-0 flex-1 items-center gap-3.5', isRejected && 'opacity-50')}>
        <ServiceIcon service={service} />
        <div className="min-w-0 flex-1">
          <Link
            href={PATHS.services.detail(service.id)}
            className="font-medium underline-offset-3 hover:underline"
          >
            {service.name}
          </Link>
          {isMissing && (
            <span className="ml-2">
              <Tag>{t('Links.missing')}</Tag>
            </span>
          )}
          <div className="text-muted-foreground text-[13px] [&>span:not(:last-child)]:after:mr-1 [&>span:not(:last-child)]:after:content-[',']">
            <span>
              {usage.value ? t(`Usages.${usage.value}`) : t('Links.unknownUsage')}
              <RevertButton
                field={usage}
                labelOf={(value) => t(`Usages.${value}`)}
                onRevert={(detected) => editLink({ id, usage: detected })}
              />
            </span>
            {resource.value && (
              <span className="wrap-anywhere">
                {resource.value}
                <RevertButton
                  field={resource}
                  onRevert={(detected) => editLink({ id, resource: detected })}
                />
              </span>
            )}
            {environment.value && (environment.value !== 'all' || environment.isCorrected) && (
              <span>
                {t(`Environments.${environment.value}`)}
                <RevertButton
                  field={environment}
                  labelOf={(value) => t(`Environments.${value}`)}
                  onRevert={(detected) => editLink({ id, environment: detected })}
                />
              </span>
            )}
          </div>
          <div className="text-muted-foreground text-xs">
            <LinkEvidence link={link} />
          </div>
        </div>
      </div>
      {actions}
    </CardRow>
  )
}
