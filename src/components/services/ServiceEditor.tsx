import { editService } from '@src/actions/services'
import { Detail } from '@src/components/detail/Detail'
import { EditableHeader } from '@src/components/detail/EditableHeader'
import { FormButtons } from '@src/components/forms/FormButtons'
import { useFocusOnMount } from '@src/components/forms/useFocusOnMount'
import { useNotify } from '@src/components/forms/useNotify'
import { useSubmission } from '@src/components/forms/useSubmission'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { SelectField } from '@src/components/ui/SelectField'
import { TextField } from '@src/components/ui/TextField'
import type { Service } from '@src/domain/service'
import { USAGES } from '@src/domain/usage'
import { PATHS } from '@src/paths'
import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { DependentProjects } from './DependentProjects'
import { useServiceDraft } from './useServiceDraft'
import { useUsageOptions } from './useUsageOptions'

export function ServiceEditor({ service }: { service: Service }) {
  const t = useTranslations()
  const notify = useNotify()
  const formId = useId()
  const nameRef = useFocusOnMount<HTMLInputElement>()
  const usageOptions = useUsageOptions(USAGES)
  const { initialValues, values, change, discard } = useServiceDraft(service)
  const { submit, isPending, errorOf } = useSubmission()

  function save(): void {
    submit(
      () => editService({ id: service.id, ...values }),
      () => {
        discard()
        notify(t('Services.saved'), () => editService({ id: service.id, ...initialValues }))
      },
    )
  }

  return (
    <Detail
      title={t('Actions.editTitle', { name: service.name })}
      parent={{ href: PATHS.services.list, label: t('Services.title') }}
      footer={
        <FormButtons
          formId={formId}
          label={t('Actions.save')}
          isPending={isPending}
          onCancel={discard}
        />
      }
    >
      <EditableHeader
        formId={formId}
        title={t('Actions.editTitle', { name: service.name })}
        tile={<ServiceIcon service={{ catalogKey: null, name: values.name }} size="large" />}
        facts={t('Links.manual')}
        onSubmit={save}
      >
        <TextField
          label={t('Services.name')}
          value={values.name}
          error={errorOf('name')}
          isTitle
          inputRef={nameRef}
          onChange={(name) => change({ name })}
        />
        <SelectField
          label={t('Links.usage')}
          options={usageOptions}
          value={values.usage}
          error={errorOf('usage')}
          onChange={(usage) => change({ usage })}
        />
      </EditableHeader>
      <DependentProjects service={service} />
    </Detail>
  )
}
