import type { ActionResult, Refused } from '@src/actions/result'
import { toastManager } from '@src/components/ui/toastManager'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useRequest } from './useRequest'

type Submission = {
  readonly isPending: boolean
  readonly errorOf: (field: string) => string | undefined
  readonly clearError: () => void
  readonly submit: <Value>(
    action: () => Promise<ActionResult<Value>>,
    onDone: (value: Value) => void,
  ) => void
}

export function useSubmission(): Submission {
  const t = useTranslations('Refusals')
  const { isPending, send } = useRequest()
  const [refused, setRefused] = useState<Refused>()

  function showRefusal(result: Refused): void {
    setRefused(result)
    if (result.field === undefined) toastManager.add({ title: t(result.refusal) })
  }

  return {
    isPending,
    errorOf: (field) => (refused && refused.field === field ? t(refused.refusal) : undefined),
    clearError: () => setRefused(undefined),
    submit: (action, onDone) =>
      send(action, {
        onDone: (value) => {
          setRefused(undefined)
          onDone(value)
        },
        onRefused: showRefusal,
      }),
  }
}
