type FieldErrorProps = {
  readonly id: string
  readonly children: string | undefined
}

export function FieldError({ id, children }: FieldErrorProps) {
  if (!children) return null

  return (
    <p id={id} role="alert" className="text-warning px-2 py-1 text-xs">
      {children}
    </p>
  )
}
