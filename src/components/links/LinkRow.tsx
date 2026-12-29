import { Collapsible } from '@base-ui/react/collapsible'
import { useFocusOnClose } from '@src/components/forms/useFocusOnClose'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { useUsageLabel } from '@src/components/services/useUsageLabel'
import { IconButton } from '@src/components/ui/IconButton'
import { Tag } from '@src/components/ui/Tag'
import { TextTooltip } from '@src/components/ui/TextTooltip'
import type { ProjectLink } from '@src/domain/project'
import { isProjectSource, resourceName } from '@src/domain/project'
import { cn } from '@src/lib/cn'
import { PATHS } from '@src/paths'
import { ArrowUpRight, ChevronDown, Lock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { LinkTree } from './LinkTree'

type LinkRowProps = {
  readonly link: ProjectLink
  readonly isOpenByDefault?: boolean
  readonly actions?: ReactNode
  readonly onEditResource?: () => void
}

export function LinkRow({ link, isOpenByDefault = false, actions, onEditResource }: LinkRowProps) {
  const t = useTranslations()
  const labelOfUsage = useUsageLabel()
  const [isOpen, setIsOpen] = useState(isOpenByDefault)
  const { service, usage, environment, isRejected, missingSince, isManual } = link
  const isUsageUnknown = usage.value === null
  const triggerRef = useFocusOnClose<HTMLButtonElement>(isUsageUnknown)

  const summary = [
    labelOfUsage(usage.value),
    resourceName(link),
    environment.value && environment.value !== 'all' && t(`Environments.${environment.value}`),
  ].filter(Boolean)

  return (
    <li className={cn(isOpen && 'bg-hover/50')}>
      <Collapsible.Root open={isOpen} onOpenChange={setIsOpen}>
        <div
          className={cn(
            'relative flex min-h-14.5 items-center gap-2 px-4 py-2.5',
            !isOpen && 'hover:bg-hover',
          )}
        >
          <Collapsible.Trigger
            ref={triggerRef}
            className="focus-visible:after:outline-ring flex min-w-0 flex-1 items-center gap-3.5 text-left outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2"
          >
            <span
              className={cn('flex min-w-0 flex-1 items-center gap-3.5', isRejected && 'opacity-50')}
            >
              <ServiceIcon service={service} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{service.name}</span>
                {!isOpen && (
                  <span className="text-muted-foreground block truncate text-[13px]">
                    {summary.join(' · ')}
                  </span>
                )}
              </span>
            </span>
            {isManual && !isOpen && !isRejected && (
              <span className="text-muted-foreground text-[12.5px] @max-[600px]:hidden">
                {t('Links.manual')}
              </span>
            )}
            {!isRejected && (
              <span className={cn('flex shrink-0 gap-1.5', isOpen && '@max-[600px]:hidden')}>
                {isUsageUnknown && <Tag>{t('Links.toClarify')}</Tag>}
                {missingSince && <Tag tone="warning">{t('Links.missing')}</Tag>}
              </span>
            )}
          </Collapsible.Trigger>
          {(isOpen || isRejected) && (
            <div className="relative flex shrink-0 items-center gap-0.5">
              {isOpen && (
                <IconButton label={t('Links.openService')} href={PATHS.services.detail(service.id)}>
                  <ArrowUpRight />
                </IconButton>
              )}
              {actions}
            </div>
          )}
          {isProjectSource(link) && (
            <TextTooltip label={t('Links.source')}>
              <span className="text-muted-foreground relative grid size-7.5 shrink-0 place-items-center">
                <Lock className="size-3.5" />
                <span className="sr-only">{t('Links.source')}</span>
              </span>
            </TextTooltip>
          )}
          <ChevronDown
            className={cn(
              'text-muted-foreground size-4 shrink-0 transition-transform',
              isOpen && 'rotate-180',
            )}
          />
        </div>
        <Collapsible.Panel>
          <LinkTree link={link} onEditResource={onEditResource} />
        </Collapsible.Panel>
      </Collapsible.Root>
    </li>
  )
}
