import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { CardRow } from '@src/components/detail/CardRow'
import { IconButton } from '@src/components/ui/IconButton'
import type { UnreleasedWork } from '@src/domain/deployment'
import { cn } from '@src/lib/cn'
import { GitCompareArrows } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { DatedCommit } from './DatedCommit'

export function UnreleasedCommits({ unreleased }: { unreleased: UnreleasedWork }) {
  const t = useTranslations('Versions')
  const { count, comparisonUrl, commits } = unreleased
  const hiddenCount = count - commits.length

  return (
    <Block
      title={t('unreleased')}
      count={count}
      action={
        <IconButton label={t('compare')} href={comparisonUrl} target="_blank" rel="noreferrer">
          <GitCompareArrows />
        </IconButton>
      }
    >
      <Card>
        {commits.map(({ commit, title, url, createdAt }) => (
          <CardRow key={commit}>
            <span
              className={cn('min-w-0 flex-1 truncate', title === null && 'text-muted-foreground')}
            >
              {title ?? t('hiddenTitle')}
            </span>
            <DatedCommit commit={commit} url={url} createdAt={createdAt} />
          </CardRow>
        ))}
      </Card>
      {hiddenCount > 0 && (
        <p className="text-muted-foreground mt-2 text-[13px]">
          {t('olderCommits', { count: hiddenCount })}
        </p>
      )}
    </Block>
  )
}
