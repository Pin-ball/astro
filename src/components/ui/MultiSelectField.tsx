import { Select } from '@base-ui/react/select'
import { ChevronDown, Plus } from 'lucide-react'
import { useId } from 'react'
import { FieldError } from './FieldError'
import type { SelectOption } from './SelectOptions'
import { SelectOptions } from './SelectOptions'
import { SelectTrigger } from './SelectTrigger'

type MultiSelectFieldProps = {
  readonly label: string
  readonly options: readonly SelectOption[]
  readonly values: readonly string[]
  readonly error?: string | undefined
  readonly onChange: (values: readonly string[]) => void
}

export function MultiSelectField({
  label,
  options,
  values,
  error,
  onChange,
}: MultiSelectFieldProps) {
  const errorId = useId()

  return (
    <div>
      <Select.Root multiple value={values} onValueChange={onChange}>
        <SelectTrigger
          label={label}
          errorId={error ? errorId : undefined}
          className="bg-transparent"
        >
          <Plus />
          {label}
          <ChevronDown />
        </SelectTrigger>
        <SelectOptions options={options} />
      </Select.Root>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  )
}
