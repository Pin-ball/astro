import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { StepSummary } from '@src/components/scanning/StepSummary'
import type { TrackedRepository } from '@src/domain/repositoryOffer'
import type { ScanStep } from '@src/domain/scan'
import { describePlatform } from '@src/domain/service'

type RepositoryLabelProps = {
  readonly repository: Pick<TrackedRepository, 'platform' | 'fullName'>
  readonly step: ScanStep | undefined
}

export function RepositoryLabel({ repository, step }: RepositoryLabelProps) {
  return (
    <>
      <ServiceIcon service={describePlatform(repository.platform)} size="small" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium wrap-anywhere">{repository.fullName}</span>
        {step && <StepSummary step={step} />}
      </span>
    </>
  )
}
