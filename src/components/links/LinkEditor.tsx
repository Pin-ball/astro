import { editLink } from '@src/actions/links'
import type { ProjectLink } from '@src/domain/project'
import { useTranslations } from 'next-intl'
import { CardRow } from '../detail/CardRow'
import { useFocusOnMount } from '../forms/useFocusOnMount'
import { useNotify } from '../forms/useNotify'
import { useSubmission } from '../forms/useSubmission'
import { ServiceIcon } from '../icons/ServiceIcon'
import { useUsageOptions } from '../services/useUsageOptions'
import { changedValues } from '../workspace/changedValues'
import { LinkEvidence } from './LinkEvidence'
import { LinkFields } from './LinkFields'
import { LinkForm } from './LinkForm'
import { useLinkDraft } from './useLinkDraft'

type LinkEditorProps = {
  readonly link: ProjectLink
}

export function LinkEditor({ link }: LinkEditorProps) {
  const t = useTranslations()
  const notify = useNotify()
  const usageRef = useFocusOnMount<HTMLDivElement>()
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
          usageRef={usageRef}
          usageOptions={usageOptions}
          values={values}
          errorOf={errorOf}
          onChange={change}
        />
        <div className="text-muted-foreground text-xs">
          <LinkEvidence link={link} />
        </div>
      </LinkForm>
    </CardRow>
  )
}
