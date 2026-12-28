import type { ReactNode } from 'react'

type FormProps = {
  readonly id: string
  readonly className?: string
  readonly children: ReactNode
  readonly onSubmit: () => void
}

export function Form({ id, className, children, onSubmit }: FormProps) {
  return (
    <form
      id={id}
      noValidate
      className={className}
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      {children}
    </form>
  )
}
