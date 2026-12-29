import { dismissVariable, reopenVariable } from '@src/actions/questions'
import { CardRow } from '@src/components/detail/CardRow'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { Button } from '@src/components/ui/Button'
import type { VariableQuestion } from '@src/domain/project'
import { useTranslations } from 'next-intl'
import { EvidenceSource } from './EvidenceSource'

export function DismissedQuestion({ question }: { question: VariableQuestion }) {
  const t = useTranslations('Questions')
  const notify = useNotify()
  const { send, isPending } = useRequest()
  const { id, signal: variable } = question

  function reopen(): void {
    send(() => reopenVariable(id), {
      onDone: () => notify(t('reopened', { variable }), () => dismissVariable(id)),
    })
  }

  return (
    <CardRow>
      <div className="text-muted-foreground min-w-0 flex-1 text-xs">
        <EvidenceSource evidence={question} />
      </div>
      <Button variant="ghost" disabled={isPending} onClick={reopen}>
        {t('reopen')}
      </Button>
    </CardRow>
  )
}
