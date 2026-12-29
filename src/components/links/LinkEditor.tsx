import { editLink } from '@src/actions/links'
import { CardRow } from '@src/components/detail/CardRow'
import { useFocusOnMount } from '@src/components/forms/useFocusOnMount'
import { useNotify } from '@src/components/forms/useNotify'
import { useSubmission } from '@src/components/forms/useSubmission'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { useUsageOptions } from '@src/components/services/useUsageOptions'
import { changedValues } from '@src/components/workspace/changedValues'
import type { ProjectLink } from '@src/domain/project'
import { useTranslations } from 'next-intl'
import { LinkEvidence } from './LinkEvidence'
import { LinkFields } from './LinkFields'
import { LinkForm } from './LinkForm'
import { useLinkDraft } from './useLinkDraft'

export type LinkField = 'usage' | 'resource'

type LinkEditorProps = {
  readonly link: ProjectLink
  readonly focusedField: LinkField
}

export function LinkEditor({ link, focusedField }: LinkEditorProps) {
  const t = useTranslations()
  const notify = useNotify()
  const usageRef = useFocusOnMount<HTMLDivElement>()
  const resourceRef = useFocusOnMount<HTMLInputElement>()
  const { initialValues, values, change, discard } = useLinkDraft(link)
  const { submit, isPending, errorOf } = useSubmission()
  const usageOptions = useUsageOptions(link.service.usages)

  function save(): void {
    const changes = changedValues(initialValues, values)
    const previousValues = changedValues(values, initialValues)
    const wasUnknown =
      (changes.usage !== undefined && link.usage.value === null) ||
      (changes.environment !== undefined && link.environment.value === null)

    submit(
      () => editLink({ id: link.id, ...changes }),
      () => {
        discard()
        notify(
          t('Links.saved'),
          wasUnknown ? undefined : () => editLink({ id: link.id, ...previousValues }),
        )
      },
    )
  }

  return (
    <CardRow>
      <LinkForm
        icon={<ServiceIcon service={link.service} />}
        submitLabel={t('Actions.save')}
        isPending={isPending}
        onSubmit={save}
        onCancel={discard}
      >
        <span className="font-medium">{link.service.name}</span>
        <LinkFields
          usageRef={focusedField === 'usage' ? usageRef : undefined}
          resourceRef={focusedField === 'resource' ? resourceRef : undefined}
          usageOptions={usageOptions}
          values={values}
          errorOf={errorOf}
          onChange={change}
        />
        <LinkEvidence link={link} />
      </LinkForm>
    </CardRow>
  )
}
