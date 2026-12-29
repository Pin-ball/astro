import { Select } from '@base-ui/react/select'
import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { OptionHint } from './OptionHint'
import { OptionRow } from './OptionRow'
import { PopupPanel } from './PopupPanel'

export type SelectOption = {
  readonly value: string
  readonly label: string
  readonly icon?: ReactNode
  readonly hint?: string | undefined
}

export function SelectOptions({ options }: { options: readonly SelectOption[] }) {
  return (
    <Select.Portal>
      <Select.Positioner align="start" sideOffset={6} alignItemWithTrigger={false} className="z-40">
        <Select.Popup
          render={
            <PopupPanel className="max-h-[min(20rem,var(--available-height))] max-w-[min(32rem,calc(100vw-1rem))] overflow-y-auto" />
          }
        >
          <Select.List className="min-w-[max(var(--anchor-width),12rem)]">
            {options.map(({ value, label, icon, hint }) => (
              <Select.Item key={value} value={value} label={label} render={<OptionRow />}>
                {icon}
                <Select.ItemText className="max-w-[70%] shrink-0 truncate font-medium">
                  {label}
                </Select.ItemText>
                <OptionHint>{hint}</OptionHint>
                <span className="grid size-4 shrink-0 place-items-center">
                  <Select.ItemIndicator>
                    <Check />
                  </Select.ItemIndicator>
                </span>
              </Select.Item>
            ))}
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  )
}
