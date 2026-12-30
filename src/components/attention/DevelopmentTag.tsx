import { Tag } from '@src/components/ui/Tag'
import { TextTooltip } from '@src/components/ui/TextTooltip'
import { useTranslations } from 'next-intl'

export function DevelopmentTag() {
  const t = useTranslations()

  return (
    <TextTooltip label={t('Environments.development')}>
      <span className="text-muted-foreground flex">
        <Tag>
          <span aria-hidden="true">{t('ToDo.developmentTag')}</span>
          <span className="sr-only">{t('Environments.development')}</span>
        </Tag>
      </span>
    </TextTooltip>
  )
}
