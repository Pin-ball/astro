import { Button } from '@src/components/ui/Button'
import { Tag } from '@src/components/ui/Tag'
import { describePlatform } from '@src/domain/service'
import { ExternalLink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { GuidedPlatform } from './connectionGuides'
import { CONNECTION_GUIDES } from './connectionGuides'

type ConnectionStepsProps = {
  readonly platform: GuidedPlatform
  readonly children?: ReactNode
}

export function ConnectionSteps({ platform, children }: ConnectionStepsProps) {
  const t = useTranslations('Connectors')
  const { tokenPage, permissions, variable } = CONNECTION_GUIDES[platform]
  const { name } = describePlatform(platform)

  return (
    <div className="grid justify-items-start gap-4">
      <ol className="marker:text-muted-foreground grid list-decimal gap-3 pl-5">
        <li className="pl-1">
          <p className="mb-2">{t(`guides.${platform}.create`)}</p>
          <Button href={tokenPage} target="_blank" rel="noreferrer">
            <ExternalLink />
            {t('openTokenPage', { platform: name })}
          </Button>
        </li>
        {permissions.length > 0 && (
          <li className="pl-1">
            {t('permissions')}
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {permissions.map((permission) => (
                <li key={permission} className="flex">
                  <Tag>{permission}</Tag>
                </li>
              ))}
            </ul>
          </li>
        )}
        <li className="pl-1">{t(`guides.${platform}.duration`)}</li>
        <li className="pl-1">
          {t.rich(platform === 'clerk' ? 'fillNamed' : 'fill', {
            variable,
            code: (text) => <code className="text-[12.5px]">{text}</code>,
          })}
        </li>
      </ol>
      {children}
    </div>
  )
}
