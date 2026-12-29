import { editLink } from '@src/actions/links'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { useUsageLabel } from '@src/components/services/useUsageLabel'
import { useUsageOptions } from '@src/components/services/useUsageOptions'
import type { ProjectLink } from '@src/domain/project'
import { useTranslations } from 'next-intl'
import { BranchSelect } from './BranchSelect'
import { RevertLink } from './RevertLink'

type LinkUsageProps = {
  readonly link: ProjectLink
  readonly isEditable: boolean
}

export function LinkUsage({ link, isEditable }: LinkUsageProps) {
  const t = useTranslations()
  const labelOfUsage = useUsageLabel()
  const notify = useNotify()
  const { send, isPending } = useRequest()
  const { id, service, usage, environment } = link
  const usageOptions = useUsageOptions(service.usages)
  const isAsked = usage.value === null && isEditable && service.usages.length > 0
  const isEnvironmentShown = environment.value !== 'all' || environment.isCorrected

  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
      {isAsked && (
        <BranchSelect
          label={t('Links.chooseUsage')}
          accessibleLabel={t('Links.chooseUsageOf', { service: service.name })}
          options={usageOptions}
          isPending={isPending}
          onChoose={(choice) =>
            send(() => editLink({ id, usage: choice }), {
              onDone: () => notify(t('Links.saved')),
            })
          }
        />
      )}
      {!isAsked && <span>{labelOfUsage(usage.value)}</span>}
      <RevertLink
        field={usage}
        labelOf={labelOfUsage}
        onRevert={(detected) => editLink({ id, usage: detected })}
      />
      {environment.value && isEnvironmentShown && (
        <span className="text-muted-foreground">{t(`Environments.${environment.value}`)}</span>
      )}
      <RevertLink
        field={environment}
        labelOf={(value) => t(`Environments.${value}`)}
        onRevert={(detected) => editLink({ id, environment: detected })}
      />
    </div>
  )
}
