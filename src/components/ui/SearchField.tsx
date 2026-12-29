import { Search } from 'lucide-react'
import type { ReactNode, Ref } from 'react'
import { TextInput } from './TextInput'

type SearchFieldProps = {
  readonly label: string
  readonly value: string
  readonly inputRef?: Ref<HTMLInputElement>
  readonly children?: ReactNode
  readonly onChange: (query: string) => void
}

export function SearchField({ label, value, inputRef, children, onChange }: SearchFieldProps) {
  return (
    <div className="bg-hover text-muted-foreground has-[input:focus]:ring-ring flex h-9 min-w-0 flex-1 items-center gap-0.5 rounded-[9px] pr-0.75 pl-2.75 has-[input:focus]:ring-1">
      <Search className="mr-2 size-3.75 shrink-0" />
      <TextInput
        ref={inputRef}
        value={value}
        placeholder={label}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return

          onChange('')
          event.currentTarget.blur()
        }}
      />
      {children}
    </div>
  )
}
