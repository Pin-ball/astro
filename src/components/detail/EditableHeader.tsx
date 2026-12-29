import { Form } from '@src/components/forms/Form'
import type { ReactNode } from 'react'

type EditableHeaderProps = {
  readonly formId: string
  readonly title: string
  readonly tile: ReactNode
  readonly facts: ReactNode
  readonly children: ReactNode
  readonly onSubmit: () => void
}

export function EditableHeader({
  formId,
  title,
  tile,
  facts,
  children,
  onSubmit,
}: EditableHeaderProps) {
  return (
    <Form id={formId} onSubmit={onSubmit}>
      <h1 className="sr-only">{title}</h1>
      <div className="flex items-start gap-3.5">
        {tile}
        <div className="-mt-1.25 -ml-2 grid max-w-140 min-w-0 flex-1 gap-1">{children}</div>
      </div>
      <div className="text-muted-foreground mt-3.5 flex flex-wrap items-start gap-x-3.5 gap-y-2 pl-13.5 text-[13px] @max-[600px]:pl-0">
        {facts}
      </div>
    </Form>
  )
}
