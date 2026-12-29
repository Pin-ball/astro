import { dismissVariable, reopenVariable } from '@src/actions/questions'
import { CardRow } from '@src/components/detail/CardRow'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { Button } from '@src/components/ui/Button'
import type { VariableQuestion } from '@src/domain/project'
import { useTranslations } from 'next-intl'
import { EvidenceLink } from './EvidenceLink'
import { EvidenceRow } from './EvidenceRow'
import { QuestionTile } from './QuestionTile'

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
      <QuestionTile />
      <div className="min-w-0 flex-1 text-xs">
        <EvidenceRow source={question.file}>
          <EvidenceLink evidence={question} />
        </EvidenceRow>
      </div>
      <Button disabled={isPending} onClick={reopen}>
        {t('reopen')}
      </Button>
    </CardRow>
  )
}
