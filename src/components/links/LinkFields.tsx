import { SelectField } from '@src/components/ui/SelectField'
import type { SelectOption } from '@src/components/ui/SelectOptions'
import { TextField } from '@src/components/ui/TextField'
import { SERVICE_ENVIRONMENTS } from '@src/domain/projectService'
import { CircleQuestionMark, LayoutGrid, Rocket } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { Ref } from 'react'
import type { LinkValues } from './useLinkDraft'

type LinkFieldsProps = {
  readonly usageOptions: readonly SelectOption[]
  readonly values: LinkValues
  readonly usageRef?: Ref<HTMLDivElement> | undefined
  readonly resourceRef?: Ref<HTMLInputElement> | undefined
  readonly errorOf: (field: 'usage' | 'resource') => string | undefined
  readonly onChange: (changes: Partial<LinkValues>) => void
}

const ENVIRONMENT_ICONS = {
  all: <LayoutGrid />,
  production: <Rocket />,
  preview: <CircleQuestionMark />,
}

export function LinkFields({
  usageOptions,
  values,
  usageRef,
  resourceRef,
  errorOf,
  onChange,
}: LinkFieldsProps) {
  const t = useTranslations()

  return (
    <div className="flex flex-wrap gap-2">
      <SelectField
        label={t('Links.usage')}
        options={usageOptions}
        value={values.usage}
        error={errorOf('usage')}
        triggerRef={usageRef}
        onChange={(usage) => onChange({ usage })}
      />
      <SelectField
        label={t('Links.environment')}
        options={SERVICE_ENVIRONMENTS.map((environment) => ({
          value: environment,
          label: t(`Environments.${environment}`),
          icon: ENVIRONMENT_ICONS[environment],
        }))}
        value={values.environment}
        onChange={(environment) => onChange({ environment })}
      />
      <TextField
        label={t('Links.resource')}
        placeholder={t('Links.optionalResource')}
        value={values.resource}
        error={errorOf('resource')}
        inputRef={resourceRef}
        className="flex-[1_1_220px]"
        onChange={(resource) => onChange({ resource })}
      />
    </div>
  )
}
