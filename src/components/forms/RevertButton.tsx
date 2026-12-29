import type { ActionResult } from '@src/actions/result'
import { IconButton } from '@src/components/ui/IconButton'
import type { ResolvedField } from '@src/domain/resolveField'
import { Undo2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRequest } from './useRequest'

type RevertButtonProps<Value extends string> = {
  readonly field: ResolvedField<Value>
  readonly labelOf?: (value: Value) => string
  readonly onRevert: (detected: Value) => Promise<ActionResult>
}

export function RevertButton<Value extends string>({
  field: { detected, isCorrected },
  labelOf = (value) => value,
  onRevert,
}: RevertButtonProps<Value>) {
  const t = useTranslations('Actions')
  const { send, isPending } = useRequest()

  if (!isCorrected || detected === null) return null

  return (
    <IconButton
      label={t('revertTo', { value: labelOf(detected) })}
      detail={t('corrected')}
      disabled={isPending}
      className="-mr-0.5 ml-0.5 inline-grid size-5 align-middle [&_svg]:size-3.25"
      onClick={() => send(() => onRevert(detected))}
    >
      <Undo2 />
    </IconButton>
  )
}
