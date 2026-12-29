import type { ActionResult } from '@src/actions/result'
import { useFocusOnMount } from '@src/components/forms/useFocusOnMount'
import { useNotify } from '@src/components/forms/useNotify'
import { useSubmission } from '@src/components/forms/useSubmission'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { ServiceNameField } from '@src/components/services/ServiceNameField'
import { useServiceChoice } from '@src/components/services/useServiceChoice'
import type { KnownService } from '@src/domain/service'
import type { ReactNode } from 'react'
import { LinkFields } from './LinkFields'
import { LinkForm } from './LinkForm'
import type { NewLinkValues, useNewLinkDraft } from './useNewLinkDraft'

type NewLinkFormProps = {
  readonly services: readonly KnownService[]
  readonly draft: ReturnType<typeof useNewLinkDraft>
  readonly submitLabel: string
  readonly resourceField?: string
  readonly children?: ReactNode
  readonly messageOf: (serviceName: string) => string
  readonly save: (values: NewLinkValues) => Promise<ActionResult<unknown>>
}

export function NewLinkForm({
  services,
  draft,
  submitLabel,
  resourceField = 'resource',
  children,
  messageOf,
  save,
}: NewLinkFormProps) {
  const notify = useNotify()
  const nameRef = useFocusOnMount<HTMLInputElement>()
  const { submit, isPending, errorOf } = useSubmission()
  const { service, usage, usageOptions } = useServiceChoice(services, draft.values)
  const values = { ...draft.values, usage }

  function submitLink(): void {
    submit(
      () => save(values),
      () => {
        draft.discard()
        notify(messageOf(values.name.trim()))
      },
    )
  }

  return (
    <LinkForm
      icon={<ServiceIcon service={service} />}
      submitLabel={submitLabel}
      isPending={isPending}
      onSubmit={submitLink}
      onCancel={draft.discard}
    >
      {children}
      <div className="max-w-75">
        <ServiceNameField
          services={services}
          value={values.name}
          error={errorOf('name')}
          inputRef={nameRef}
          onChange={(name) => draft.change({ name })}
        />
      </div>
      <LinkFields
        usageOptions={usageOptions}
        values={values}
        errorOf={(field) => errorOf(field === 'resource' ? resourceField : field)}
        onChange={draft.change}
      />
    </LinkForm>
  )
}
