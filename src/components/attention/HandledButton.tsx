import { Button } from '@src/components/ui/Button'
import type { RequiredAction } from '@src/domain/attention'
import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useSetAside } from './useSetAside'

export function HandledButton({ action }: { action: RequiredAction }) {
  const t = useTranslations('SetAside')
  const { isPending, save } = useSetAside(action)

  return (
    <Button
      data-shortcut="e"
      disabled={isPending}
      onClick={() => save({ until: null, reason: null, handledAt: new Date() }, t('handled'))}
    >
      <Check />
      {t('handle')}
    </Button>
  )
}
