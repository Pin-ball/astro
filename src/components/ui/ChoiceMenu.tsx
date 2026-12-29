import { Menu } from '@base-ui/react/menu'
import { Check } from 'lucide-react'
import type { ReactElement } from 'react'
import { OptionRow } from './OptionRow'
import { PopupPanel } from './PopupPanel'

type Choice<Value> = {
  readonly value: Value
  readonly label: string
  readonly count?: number
}

type ChoiceMenuProps<Value> = {
  readonly trigger: ReactElement
  readonly choices: readonly Choice<Value>[]
  readonly current: Value
  readonly onChange: (value: Value) => void
}

export function ChoiceMenu<Value extends string | null>({
  trigger,
  choices,
  current,
  onChange,
}: ChoiceMenuProps<Value>) {
  return (
    <Menu.Root>
      <Menu.Trigger render={trigger} />
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} className="z-40">
          <Menu.Popup render={<PopupPanel />}>
            <Menu.RadioGroup value={current} onValueChange={onChange}>
              {choices.map(({ value, label, count }) => (
                <Menu.RadioItem
                  key={value}
                  value={value}
                  disabled={count === 0}
                  closeOnClick
                  render={<OptionRow />}
                >
                  <span className="min-w-40 flex-1">{label}</span>
                  {count !== undefined && (
                    <span className="text-muted-foreground text-[12.5px] tabular-nums">
                      {count}
                    </span>
                  )}
                  <span className="size-4">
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
