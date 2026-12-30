import { Checkbox } from '@base-ui/react/checkbox'
import { CheckMark } from '@src/components/ui/CheckMark'
import { Tag } from '@src/components/ui/Tag'
import { TextTooltip } from '@src/components/ui/TextTooltip'
import type { RepositoryRow } from '@src/domain/repositoryOffer'
import type { ScanStep } from '@src/domain/scan'
import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { RepositoryLabel } from './RepositoryLabel'

type RepositoryOptionProps = {
  readonly row: RepositoryRow
  readonly step?: ScanStep | undefined
  readonly isChosen: boolean
  readonly ageOf: (date: Date) => string
  readonly onToggle: () => void
}

export function RepositoryOption({ row, step, isChosen, ageOf, onToggle }: RepositoryOptionProps) {
  const t = useTranslations('Repositories')
  const id = useId()
  const { availability, isArchived, isFork, isCiUnread, pushedAt } = row

  return (
    <li>
      <label
        htmlFor={id}
        className="hover:bg-hover has-[[data-disabled]]:hover:bg-card flex min-h-12 cursor-pointer items-center gap-3.5 px-4 py-2 has-[[data-disabled]]:cursor-default"
      >
        <Checkbox.Root
          id={id}
          checked={isChosen}
          disabled={availability !== 'offered'}
          onCheckedChange={onToggle}
          className="shrink-0 rounded-[5px] data-disabled:opacity-45"
        >
          <CheckMark isChecked={isChosen} />
        </Checkbox.Root>
        <RepositoryLabel repository={row} step={step} />
        {isCiUnread && (
          <TextTooltip label={t('ciUnreadReason')}>
            <span className="inline-flex">
              <Tag tone="warning">{t('ciUnread')}</Tag>
            </span>
          </TextTooltip>
        )}
        {isArchived && <Tag>{t('archived')}</Tag>}
        {isFork && <Tag>{t('fork')}</Tag>}
        {availability === 'gone' && <Tag>{t('gone')}</Tag>}
        {pushedAt && (
          <span className="text-muted-foreground text-[13px] whitespace-nowrap @max-[600px]:hidden">
            {ageOf(pushedAt)}
          </span>
        )}
      </label>
    </li>
  )
}
