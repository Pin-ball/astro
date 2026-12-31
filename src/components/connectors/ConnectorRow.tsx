'use client'

import { testConnection } from '@src/actions/connectors'
import { CollapsibleRow } from '@src/components/detail/CollapsibleRow'
import { useRequest } from '@src/components/forms/useRequest'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { Button } from '@src/components/ui/Button'
import type { AccessTest, Connection } from '@src/domain/connection'
import { canBeDisabled } from '@src/domain/connection'
import { cn } from '@src/lib/cn'
import { PlugZap } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { ConnectionStatus } from './ConnectionStatus'
import { ConnectionSteps } from './ConnectionSteps'
import { ConnectorSwitch } from './ConnectorSwitch'
import type { GuidedPlatform } from './connectionGuides'
import { CONNECTION_GUIDES } from './connectionGuides'

type ConnectorRowProps = {
  readonly platform: GuidedPlatform
  readonly connection: Connection
}

export function ConnectorRow({ platform, connection }: ConnectorRowProps) {
  const t = useTranslations('Connectors')
  const { isPending, send } = useRequest()
  const [tests, setTests] = useState<readonly AccessTest[]>([])
  const [isGuideOpen, setIsGuideOpen] = useState(!connection.isConfigured)

  const { name, isConfigured, isDisabled, projectNames } = connection
  const { isRead } = CONNECTION_GUIDES[platform]
  const facts = [
    { label: t('reads'), value: t(`guides.${platform}.reads`) },
    { label: t('neverReads'), value: t(`guides.${platform}.neverReads`) },
    { label: t('projects'), value: projectNames.join(', ') || t('noProject') },
  ]

  function test(): void {
    setTests([])
    send(() => testConnection(platform), {
      onDone: (results) => {
        setTests(results)
        if (results.some(({ failure }) => failure !== null)) setIsGuideOpen(true)
      },
    })
  }

  return (
    <CollapsibleRow
      isOpenByDefault={!isConfigured && !isDisabled && projectNames.length > 0}
      summary={
        <>
          <ServiceIcon service={connection} />
          <span className="min-w-0 flex-1">
            <span className={cn('block font-medium', isDisabled && 'text-muted-foreground')}>
              {name}
            </span>
            <span className="text-muted-foreground block text-[13px]">
              {t(`guides.${platform}.role`)}
            </span>
          </span>
          <ConnectionStatus
            isConfigured={isConfigured}
            isDisabled={isDisabled}
            projectNames={projectNames}
            tests={tests}
          />
        </>
      }
    >
      <div className="grid gap-5 px-4 pt-1 pb-5 sm:pl-15.5">
        {!isRead && !isDisabled && <p className="text-muted-foreground">{t('notReadYet')}</p>}
        <dl className="grid gap-2">
          {facts.map(({ label, value }) => (
            <div key={label} className="flex gap-4 max-sm:flex-col max-sm:gap-0">
              <dt className="text-muted-foreground w-28 shrink-0">{label}</dt>
              <dd className="min-w-0">{value}</dd>
            </div>
          ))}
        </dl>
        {isConfigured && !isDisabled && (
          <div>
            <div className="flex flex-wrap gap-2">
              <Button disabled={isPending} onClick={test}>
                <PlugZap />
                {t(isPending ? 'testing' : 'test')}
              </Button>
              <Button
                variant="ghost"
                aria-expanded={isGuideOpen}
                onClick={() => setIsGuideOpen(!isGuideOpen)}
              >
                {t('replaceToken')}
              </Button>
            </div>
            <div role="status">
              {tests.length > 0 && (
                <ul className="mt-5 grid gap-1">
                  {[...tests.entries()].map(([position, { name: application, failure }]) => (
                    <li key={position} className="flex flex-wrap gap-x-2.5">
                      {application && <span className="font-medium">{application}</span>}
                      <span>{t(failure === null ? 'accepted' : `failures.${failure}`)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
        {isGuideOpen && !isDisabled && <ConnectionSteps platform={platform} />}
        {canBeDisabled(platform) && (
          <ConnectorSwitch platform={platform} name={name} isDisabled={isDisabled} />
        )}
      </div>
    </CollapsibleRow>
  )
}
