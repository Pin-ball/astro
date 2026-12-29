'use client'

import { Detail } from '@src/components/detail/Detail'
import { DetailHeader } from '@src/components/detail/DetailHeader'
import { usePinnedAddress } from '@src/components/detail/usePinnedAddress'
import { useFocusOnClose } from '@src/components/forms/useFocusOnClose'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { Button } from '@src/components/ui/Button'
import type { Service } from '@src/domain/service'
import { countDependentProjects } from '@src/domain/service'
import { PATHS } from '@src/paths'
import { Pencil } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { DependentProjects } from './DependentProjects'
import { ServiceEditor } from './ServiceEditor'
import { useServiceDraft } from './useServiceDraft'
import { useUsageSummary } from './useUsageSummary'

export function ServiceDetail({ service }: { service: Service }) {
  const t = useTranslations()
  const summarizeUsages = useUsageSummary()
  const draft = useServiceDraft(service)
  const editRef = useFocusOnClose<HTMLButtonElement>(draft.isOpen)
  const pinAddress = usePinnedAddress(PATHS.services.detail(service.id))

  function edit(): void {
    draft.open()
    pinAddress()
  }

  if (draft.isOpen) return <ServiceEditor service={service} />

  const projectCount = countDependentProjects(service.links)

  return (
    <Detail title={service.name} parent={{ href: PATHS.services.list, label: t('Services.title') }}>
      <DetailHeader
        tile={<ServiceIcon service={service} size="large" />}
        title={service.name}
        subtitle={t('Services.summary', {
          usages: summarizeUsages(service.usages),
          count: projectCount,
        })}
        actions={
          service.isManual && (
            <Button ref={editRef} onClick={edit}>
              <Pencil />
              {t('Actions.edit')}
            </Button>
          )
        }
        facts={service.isManual && <span>{t('Links.manual')}</span>}
      />
      <DependentProjects service={service} />
    </Detail>
  )
}
