import { Menu } from '@base-ui/react/menu'
import { IconButton } from '@src/components/ui/IconButton'
import { OptionRow } from '@src/components/ui/OptionRow'
import { PopupPanel } from '@src/components/ui/PopupPanel'
import { ArrowDownUp, Check } from 'lucide-react'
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
    <Menu.Root>
      <Menu.Trigger
        render={
          <IconButton label={t('sort')} detail={t('currentSort', { sort: current.label })}>
            <ArrowDownUp />
          </IconButton>
        }
      />
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} className="z-40">
          <Menu.Popup render={<PopupPanel />}>
            <Menu.RadioGroup value={current.key} onValueChange={onChange}>
              {sorts.map(({ key, label }) => (
                <Menu.RadioItem key={key} value={key} closeOnClick render={<OptionRow />}>
                  <span className="min-w-40">{label}</span>
                  <span className="ml-auto size-4">
                    <Menu.RadioItemIndicator>
                      <Check />
                    </Menu.RadioItemIndicator>
                  </span>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
