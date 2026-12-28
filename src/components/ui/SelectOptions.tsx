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
      <Select.Positioner
        align="start"
        sideOffset={6}
        alignItemWithTrigger={false}
        className="z-40 max-w-[calc(100vw-1rem)]"
      >
        <Select.Popup
          render={
            <PopupPanel className="max-h-[min(20rem,var(--available-height))] overflow-y-auto" />
          }
        >
          <Select.List className="min-w-[max(var(--anchor-width),12rem)]">
            {options.map(({ value, label, icon, hint }) => (
              <Select.Item key={value} value={value} label={label} render={<OptionRow />}>
                {icon}
                <Select.ItemText className="font-medium">{label}</Select.ItemText>
                <OptionHint>{hint}</OptionHint>
                <span className="grid size-4 place-items-center">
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
