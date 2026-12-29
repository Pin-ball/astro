import { Select } from '@base-ui/react/select'
import { cn } from '@src/lib/cn'
import { ChevronDown } from 'lucide-react'
import type { Ref } from 'react'
import { useId } from 'react'
import { FieldError } from './FieldError'
import type { SelectOption } from './SelectOptions'
import { SelectOptions } from './SelectOptions'
import { SelectTrigger } from './SelectTrigger'

type SelectFieldProps = {
  readonly label: string
  readonly accessibleLabel?: string
  readonly options: readonly SelectOption[]
  readonly value: string
  readonly isListOnly?: boolean
  readonly error?: string | undefined
  readonly triggerRef?: Ref<HTMLDivElement> | undefined
  readonly onChange: (value: string) => void
}

export function SelectField({
  label,
  accessibleLabel = label,
  options,
  value,
  isListOnly = false,
  error,
  triggerRef,
  onChange,
}: SelectFieldProps) {
  const errorId = useId()
  const selected = options.find((option) => option.value === value)

  function change(next: string | null, { reason }: Select.Root.ChangeEventDetails): void {
    if (next === null || (isListOnly && reason !== 'item-press')) return

    onChange(next)
  }

  return (
    <div>
      <Select.Root value={selected ? value : null} onValueChange={change}>
        <SelectTrigger
          ref={triggerRef}
          label={selected ? `${accessibleLabel}: ${selected.label}` : accessibleLabel}
          errorId={error ? errorId : undefined}
        >
          {selected?.icon}
          <span className={cn(selected && 'text-foreground')}>{selected?.label ?? label}</span>
          <ChevronDown />
        </SelectTrigger>
        <SelectOptions options={options} />
      </Select.Root>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  )
}
