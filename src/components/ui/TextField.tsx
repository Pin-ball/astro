import { cn } from '@src/lib/cn'
import type { ReactNode, Ref } from 'react'
import { useId } from 'react'
import { FieldBox } from './FieldBox'
import { FieldError } from './FieldError'
import { TextInput } from './TextInput'

type TextFieldProps = {
  readonly label: string
  readonly placeholder?: string
  readonly value: string
  readonly error?: string | undefined
  readonly icon?: ReactNode
  readonly isTitle?: boolean
  readonly className?: string
  readonly form?: string
  readonly inputRef?: Ref<HTMLInputElement> | undefined
  readonly onChange: (value: string) => void
}

export function TextField({
  label,
  placeholder = label,
  value,
  error,
  icon,
  isTitle = false,
  className,
  form,
  inputRef,
  onChange,
}: TextFieldProps) {
  const errorId = useId()

  return (
    <div className={cn('min-w-0', className)}>
      <FieldBox isTitle={isTitle}>
        {icon}
        <TextInput
          isTitle={isTitle}
          form={form}
          ref={inputRef}
          value={value}
          placeholder={placeholder}
          aria-label={label}
          aria-invalid={error !== undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      </FieldBox>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  )
}
