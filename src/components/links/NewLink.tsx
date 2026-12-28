import { addLinks } from '@src/actions/links'
import type { Project } from '@src/domain/project'
import type { KnownService } from '@src/domain/service'
import { useTranslations } from 'next-intl'
import { Card } from '../detail/Card'
import { CardRow } from '../detail/CardRow'
import { useFocusOnMount } from '../forms/useFocusOnMount'
import { useNotify } from '../forms/useNotify'
import { useSubmission } from '../forms/useSubmission'
import { ServiceIcon } from '../icons/ServiceIcon'
import { ServiceNameField } from '../services/ServiceNameField'
import { useServiceChoice } from '../services/useServiceChoice'
import { LinkFields } from './LinkFields'
import { LinkForm } from './LinkForm'
import { useNewLinkDraft } from './useNewLinkDraft'

type NewLinkProps = {
  readonly project: Project
  readonly services: readonly KnownService[]
}

export function NewLink({ project, services }: NewLinkProps) {
  const t = useTranslations('Links')
  const notify = useNotify()
  const nameRef = useFocusOnMount<HTMLInputElement>()
  const { values, change, discard } = useNewLinkDraft(project.id)
  const { submit, isPending, errorOf } = useSubmission()
  const { service, usage, usageOptions } = useServiceChoice(services, values)

  function save(): void {
    submit(
      () =>
        addLinks({
          name: values.name,
          usage,
          environment: values.environment,
          projects: [{ projectId: project.id, resource: values.resource }],
        }),
      () => {
        discard()
        notify(t('linked', { service: values.name.trim() }))
      },
    )
  }

  return (
    <div className="mb-3">
      <Card>
        <CardRow>
          <LinkForm
            icon={<ServiceIcon service={service} />}
            submitLabel={t('link')}
            isPending={isPending}
            onSubmit={save}
            onCancel={discard}
          >
            <div className="max-w-75">
              <ServiceNameField
                services={services}
                value={values.name}
                error={errorOf('name')}
                inputRef={nameRef}
                onChange={(name) => change({ name })}
              />
            </div>
            <LinkFields
              usageOptions={usageOptions}
              values={{ ...values, usage }}
              errorOf={(field) => errorOf(field === 'resource' ? 'projects.0.resource' : field)}
              onChange={change}
            />
          </LinkForm>
        </CardRow>
      </Card>
    </div>
  )
}
