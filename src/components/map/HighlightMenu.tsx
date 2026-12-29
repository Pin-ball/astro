import { ChoiceMenu } from '@src/components/ui/ChoiceMenu'
import { IconButton } from '@src/components/ui/IconButton'
import type { Highlight } from '@src/domain/graph/emphasis'
import { HIGHLIGHTS } from '@src/domain/graph/emphasis'
import { cn } from '@src/lib/cn'
import { Spotlight } from 'lucide-react'
import { useTranslations } from 'next-intl'

type HighlightMenuProps = {
  readonly current: Highlight | null
  readonly countOf: (highlight: Highlight) => number
  readonly onChange: (highlight: Highlight | null) => void
}

export function HighlightMenu({ current, countOf, onChange }: HighlightMenuProps) {
  const t = useTranslations('Map')

  return (
    <ChoiceMenu
      trigger={
        <IconButton
          label={t('highlight')}
          detail={current === null ? undefined : t(`highlights.${current}`)}
          className={cn(current !== null && 'bg-accent text-foreground')}
        >
          <Spotlight />
        </IconButton>
      }
      choices={[
        { value: null, label: t('noHighlight') },
        ...HIGHLIGHTS.map((highlight) => ({
          value: highlight,
          label: t(`highlights.${highlight}`),
          count: countOf(highlight),
        })),
      ]}
      current={current}
      onChange={onChange}
    />
  )
}
