import type { ActionResult } from '@src/actions/result'
import { useRequest } from '@src/components/forms/useRequest'
import { TextTooltip } from '@src/components/ui/TextTooltip'
import type { ResolvedField } from '@src/domain/resolveField'
import { Undo2 } from 'lucide-react'
import { useTranslations } from 'next-intl'

type RevertLinkProps<Value extends string> = {
  readonly field: ResolvedField<Value>
  readonly labelOf?: (value: Value) => string
  readonly onRevert: (detected: Value) => Promise<ActionResult>
}

export function RevertLink<Value extends string>({
  field: { detected, isCorrected },
  labelOf = (value) => value,
  onRevert,
}: RevertLinkProps<Value>) {
  const t = useTranslations('Actions')
  const { send, isPending } = useRequest()

  if (!isCorrected || detected === null) return null

  return (
    <TextTooltip label={t('corrected')}>
      <button
        type="button"
        disabled={isPending}
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.25 text-left text-[12.5px] [&_svg]:size-3.25 [&_svg]:shrink-0"
        onClick={() => send(() => onRevert(detected))}
      >
        <Undo2 />
        {t('revertTo', { value: labelOf(detected) })}
      </button>
    </TextTooltip>
  )
}
