import { Popover } from '@base-ui/react/popover'
import { Button } from '@src/components/ui/Button'
import { PopupPanel } from '@src/components/ui/PopupPanel'
import type { RequiredAction } from '@src/domain/attention'
import { AlarmClock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { SetAsideChoices } from './SetAsideChoices'
import { useSetAside } from './useSetAside'

export function SetAsideMenu({ action }: { action: RequiredAction }) {
  const t = useTranslations('SetAside')
  const [isOpen, setIsOpen] = useState(false)
  const { isPending, save } = useSetAside(action)

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger data-shortcut="s" render={<Button />}>
        <AlarmClock />
        {t('setAside')}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={8} className="z-40">
          <Popover.Popup
            aria-label={t('setAside')}
            render={<PopupPanel className="w-76 overflow-y-auto p-3.5" />}
          >
            <SetAsideChoices
              isPending={isPending}
              onChoose={(outcome) => save(outcome, t(outcome.reason ? 'ignored' : 'postponed'))}
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
