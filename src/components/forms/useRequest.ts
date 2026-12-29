import type { ActionResult, Refused } from '@src/actions/result'
import { toastManager } from '@src/components/ui/toastManager'
import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'
import { useReportFailure } from './useReportFailure'

type Handlers<Value> = {
  readonly onDone?: (value: Value) => void
  readonly onRefused?: (refused: Refused) => void
}

type Request = {
  readonly isPending: boolean
  readonly send: <Value>(
    action: () => Promise<ActionResult<Value>>,
    handlers?: Handlers<Value>,
  ) => void
}

export function useRequest(): Request {
  const t = useTranslations('Refusals')
  const reportFailure = useReportFailure()
  const [isRunning, setIsRunning] = useState(false)
  const [isSettling, startTransition] = useTransition()

  function notifyRefusal({ refusal }: Refused): void {
    toastManager.add({ title: t(refusal) })
  }

  function settle(finish: () => void): void {
    startTransition(() => {
      setIsRunning(false)
      finish()
    })
  }

  return {
    isPending: isRunning || isSettling,
    send: (action, { onDone, onRefused = notifyRefusal } = {}) => {
      setIsRunning(true)
      action().then(
        (result) =>
          settle(() => {
            if (result.status === 'done') onDone?.(result.value)
            else onRefused(result)
          }),
        (error) => settle(() => reportFailure(error)),
      )
    },
  }
}
