import { editService } from '@src/actions/services'
import type { Service } from '@src/domain/service'
import { USAGES } from '@src/domain/usage'
import { PATHS } from '@src/paths'
import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { Detail } from '../detail/Detail'
import { EditableHeader } from '../detail/EditableHeader'
import { FormButtons } from '../forms/FormButtons'
import { useFocusOnMount } from '../forms/useFocusOnMount'
import { useNotify } from '../forms/useNotify'
import { useSubmission } from '../forms/useSubmission'
import { ServiceIcon } from '../icons/ServiceIcon'
import { SelectField } from '../ui/SelectField'
import { TextField } from '../ui/TextField'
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
