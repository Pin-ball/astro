import type { DeploymentWithUrl } from '@src/domain/deployment'
import { cn } from '@src/lib/cn'
import { DatedCommit } from './DatedCommit'

type DeploymentLineProps = {
  readonly label: string
  readonly deployment: DeploymentWithUrl | null
  readonly className?: string
}

export function DeploymentLine({ label, deployment, className }: DeploymentLineProps) {
  return (
    <div className={cn('flex flex-wrap justify-between gap-x-4 text-[13px]', className)}>
      {label}
      {deployment && (
        <DatedCommit
          commit={deployment.commit}
          url={deployment.commitUrl}
          createdAt={deployment.createdAt}
        />
      )}
    </div>
  )
}
