import { ChoiceMenu } from '@src/components/ui/ChoiceMenu'
import { IconButton } from '@src/components/ui/IconButton'
import { ArrowDownUp } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ListSort } from './selectItems'

type SortMenuProps<Item> = {
  readonly sorts: readonly ListSort<Item>[]
  readonly current: ListSort<Item>
  readonly onChange: (key: string) => void
}

export function SortMenu<Item>({ sorts, current, onChange }: SortMenuProps<Item>) {
  const t = useTranslations('List')

  return (
    <ChoiceMenu
      trigger={
        <IconButton
          label={t('sort')}
          detail={t('currentSort', { sort: current.label })}
          isActive={current.key !== sorts[0]?.key}
        >
          <ArrowDownUp />
        </IconButton>
      }
      choices={sorts.map(({ key, label }) => ({ value: key, label }))}
      current={current.key}
      onChange={onChange}
    />
  )
}
