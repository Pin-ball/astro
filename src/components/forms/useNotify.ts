import type { ActionResult } from '@src/actions/result'
import { toastManager } from '@src/components/ui/toastManager'
import { useTranslations } from 'next-intl'
import { useRequest } from './useRequest'

type Undo = () => Promise<ActionResult<unknown>>

export function useNotify() {
  const t = useTranslations('Actions')
  const { send } = useRequest()

  return (message: string, undo?: Undo): void => {
    const id = toastManager.add({
      title: message,
      ...(undo && {
        actionProps: {
          children: t('undo'),
          onClick: () => {
            toastManager.close(id)
            send(undo)
          },
        },
      }),
    })
  }
}
