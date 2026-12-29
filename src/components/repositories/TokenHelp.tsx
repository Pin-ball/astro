import { Button } from '@src/components/ui/Button'
import { describePlatform } from '@src/domain/service'
import { ExternalLink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { CodePlatform } from './codePlatforms'
import { TOKEN_PAGES } from './codePlatforms'

type TokenHelpProps = {
  readonly platform: CodePlatform
  readonly children?: ReactNode
}

export function TokenHelp({ platform, children }: TokenHelpProps) {
  const t = useTranslations('Repositories')
  const { name } = describePlatform(platform)

  return (
    <div className="grid justify-items-start gap-3">
      <p className="text-muted-foreground">{t(`tokenHelp.${platform}`)}</p>
      <div className="flex flex-wrap gap-2">
        <Button href={TOKEN_PAGES[platform]} target="_blank" rel="noreferrer">
          <ExternalLink />
          {t('createToken', { platform: name })}
        </Button>
        {children}
      </div>
    </div>
  )
}
