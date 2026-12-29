import type { ScanStep } from '@src/domain/scan'
import { cn } from '@src/lib/cn'
import { useStepSummary } from './useStepSummary'

export function StepSummary({ step }: { step: ScanStep }) {
  const describeStep = useStepSummary()

  return (
    <span
      className={cn(
        'text-muted-foreground block text-[13px]',
        (step.state === 'failed' || step.isPartial) && 'text-warning',
      )}
    >
      {describeStep(step)}
    </span>
  )
}
