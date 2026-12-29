import { Form } from '@src/components/forms/Form'
import { FormButtons } from '@src/components/forms/FormButtons'
import type { ReactNode } from 'react'
import { useId } from 'react'

type LinkFormProps = {
  readonly icon: ReactNode
  readonly submitLabel: string
  readonly isPending: boolean
  readonly children: ReactNode
  readonly onSubmit: () => void
  readonly onCancel: () => void
}

export function LinkForm({
  icon,
  submitLabel,
  isPending,
  children,
  onSubmit,
  onCancel,
}: LinkFormProps) {
  const formId = useId()

  return (
    <Form id={formId} className="flex min-w-0 flex-1 items-start gap-3.5 py-1" onSubmit={onSubmit}>
      {icon}
      <div className="grid min-w-0 flex-1 gap-2">
        {children}
        <div className="flex gap-2">
          <FormButtons
            formId={formId}
            label={submitLabel}
            isPending={isPending}
            onCancel={onCancel}
          />
        </div>
      </div>
    </Form>
  )
}
