import { SelectField } from '@src/components/ui/SelectField'
import type { SelectOption } from '@src/components/ui/SelectOptions'
import type { Ref } from 'react'
import { useState } from 'react'

type BranchSelectProps = {
  readonly label: string
  readonly accessibleLabel: string
  readonly options: readonly SelectOption[]
  readonly isPending: boolean
  readonly triggerRef?: Ref<HTMLDivElement>
  readonly onChoose: (value: string) => void
}

export function BranchSelect({
  label,
  accessibleLabel,
  options,
  isPending,
  triggerRef,
  onChoose,
}: BranchSelectProps) {
  const [chosenValue, setChosenValue] = useState('')

  function choose(value: string): void {
    if (isPending) return

    setChosenValue(value)
    onChoose(value)
  }

  return (
    <div className="-my-1">
      <SelectField
        label={label}
        accessibleLabel={accessibleLabel}
        options={options}
        value={isPending ? chosenValue : ''}
        isListOnly
        triggerRef={triggerRef}
        onChange={choose}
      />
    </div>
  )
}
