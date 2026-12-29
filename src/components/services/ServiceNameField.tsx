import { Autocomplete } from '@base-ui/react/autocomplete'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { FieldBox } from '@src/components/ui/FieldBox'
import { FieldError } from '@src/components/ui/FieldError'
import { OptionHint } from '@src/components/ui/OptionHint'
import { OptionRow } from '@src/components/ui/OptionRow'
import { PopupPanel } from '@src/components/ui/PopupPanel'
import { TextInput } from '@src/components/ui/TextInput'
import type { KnownService } from '@src/domain/service'
import { findKnownService } from '@src/domain/service'
import { normalizeText } from '@src/lib/normalizeText'
import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { Ref } from 'react'
import { useId } from 'react'
import { useUsageSummary } from './useUsageSummary'

type ServiceNameFieldProps = {
  readonly services: readonly KnownService[]
  readonly value: string
  readonly error: string | undefined
  readonly isTitle?: boolean
  readonly inputRef: Ref<HTMLInputElement>
  readonly onChange: (name: string) => void
}

export function ServiceNameField({
  services,
  value,
  error,
  isTitle = false,
  inputRef,
  onChange,
}: ServiceNameFieldProps) {
  const t = useTranslations('Services')
  const summarizeUsages = useUsageSummary()
  const errorId = useId()

  const query = normalizeText(value)
  const knownService = findKnownService(services, value)
  const suggestions = knownService
    ? services
    : services.filter(({ name }) => normalizeText(name).includes(query))
  const names = suggestions.map(({ name }) => name)
  const canCreate = query !== '' && !knownService

  return (
    <div className="min-w-0">
      <Autocomplete.Root
        mode="none"
        items={canCreate ? [...names, value.trim()] : names}
        value={value}
        openOnInputClick
        onValueChange={(name, { reason }) => {
          if (reason !== 'escape-key') onChange(name)
        }}
      >
        <FieldBox isTitle={isTitle}>
          <Autocomplete.Input
            ref={inputRef}
            placeholder={t('name')}
            aria-label={t('name')}
            aria-invalid={error !== undefined}
            aria-describedby={error ? errorId : undefined}
            render={<TextInput isTitle={isTitle} />}
          />
        </FieldBox>
        <Autocomplete.Portal>
          <Autocomplete.Positioner align="start" sideOffset={8} className="z-40">
            <Autocomplete.Popup
              render={
                <PopupPanel className="max-h-[min(17rem,var(--available-height))] w-[max(var(--anchor-width),18rem)] max-w-[calc(100vw-1rem)] overflow-y-auto" />
              }
            >
              <Autocomplete.List>
                {suggestions.map((service) => (
                  <Autocomplete.Item key={service.name} value={service.name} render={<OptionRow />}>
                    <ServiceIcon service={service} size="small" />
                    <span className="font-medium">{service.name}</span>
                    <OptionHint>{summarizeUsages(service.usages)}</OptionHint>
                  </Autocomplete.Item>
                ))}
                {canCreate && (
                  <Autocomplete.Item value={value.trim()} render={<OptionRow />}>
                    <Plus />
                    <span className="truncate font-medium">
                      {t('create', { name: value.trim() })}
                    </span>
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  )
}
