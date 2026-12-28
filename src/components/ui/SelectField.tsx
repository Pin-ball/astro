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
  readonly options: readonly SelectOption[]
  readonly value: string
  readonly error?: string | undefined
  readonly triggerRef?: Ref<HTMLDivElement> | undefined
  readonly onChange: (value: string) => void
}

export function SelectField({
  label,
  options,
  value,
  error,
  triggerRef,
  onChange,
}: SelectFieldProps) {
  const errorId = useId()
  const selected = options.find((option) => option.value === value)

  return (
    <div>
      <Select.Root
        value={selected ? value : null}
        onValueChange={(next) => next !== null && onChange(next)}
      >
        <SelectTrigger
          ref={triggerRef}
          label={selected ? `${label}: ${selected.label}` : label}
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
