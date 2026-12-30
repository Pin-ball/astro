import { Popover } from '@base-ui/react/popover'
import { restoreAction, setAsideAction } from '@src/actions/setAsides'
import { useNavigateWhileMounted } from '@src/components/forms/useNavigateWhileMounted'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { Button } from '@src/components/ui/Button'
import { PopupPanel } from '@src/components/ui/PopupPanel'
import type { RequiredAction } from '@src/domain/attention'
import { listAdvisoryIds } from '@src/domain/attention'
import type { SetAsideOutcome } from '@src/domain/setAside'
import { PATHS } from '@src/paths'
import { AlarmClock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { SetAsideChoices } from './SetAsideChoices'

export function SetAsideMenu({ action }: { action: RequiredAction }) {
  const { id, level } = action
  const t = useTranslations('SetAside')
  const [isOpen, setIsOpen] = useState(false)
  const { send, isPending } = useRequest()
  const navigate = useNavigateWhileMounted()
  const notify = useNotify()

  function choose(outcome: SetAsideOutcome): void {
    send(
      () =>
        setAsideAction({
          actionId: id,
          level,
          knownAdvisories: listAdvisoryIds(action),
          ...outcome,
        }),
      {
        onDone: () => {
          setIsOpen(false)
          navigate(PATHS.toDo.list)
          notify(t(outcome.reason ? 'ignored' : 'postponed'), () => restoreAction(id))
        },
      },
    )
  }

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger render={<Button />}>
        <AlarmClock />
        {t('setAside')}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={8} className="z-40">
          <Popover.Popup
            aria-label={t('setAside')}
            render={<PopupPanel className="w-76 overflow-y-auto p-3.5" />}
          >
            <SetAsideChoices isPending={isPending} onChoose={choose} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
