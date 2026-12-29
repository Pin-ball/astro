import { dismissVariable, linkVariable, reopenVariable } from '@src/actions/questions'
import { CardRow } from '@src/components/detail/CardRow'
import { useFocusOnClose } from '@src/components/forms/useFocusOnClose'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { Button } from '@src/components/ui/Button'
import type { VariableQuestion } from '@src/domain/project'
import type { KnownService } from '@src/domain/service'
import { useTranslations } from 'next-intl'
import { NewLinkForm } from './NewLinkForm'
import { useNewLinkDraft } from './useNewLinkDraft'
import { VariableSource } from './VariableSource'

type OpenQuestionProps = {
  readonly question: VariableQuestion
  readonly services: readonly KnownService[]
}

export function OpenQuestion({ question, services }: OpenQuestionProps) {
  const t = useTranslations('Questions')
  const notify = useNotify()
  const draft = useNewLinkDraft(`questions/${question.id}`)
  const linkRef = useFocusOnClose<HTMLButtonElement>(draft.isOpen)
  const { send, isPending } = useRequest()
  const { id, signal: variable } = question

  function dismiss(): void {
    send(() => dismissVariable(id), {
      onDone: () => notify(t('dismissed', { variable }), () => reopenVariable(id)),
    })
  }

  if (draft.isOpen) {
    return (
      <CardRow>
        <NewLinkForm
          services={services}
          draft={draft}
          submitLabel={t('link')}
          messageOf={(service) => t('linked', { variable, service })}
          save={(values) => linkVariable({ id, ...values })}
        >
          <VariableSource question={question} />
        </NewLinkForm>
      </CardRow>
    )
  }

  return (
    <CardRow>
      <div className="min-w-0 flex-1">
        <VariableSource question={question} />
      </div>
      <div className="flex shrink-0 flex-wrap justify-end gap-1">
        <Button ref={linkRef} onClick={draft.open}>
          {t('link')}
        </Button>
        <Button variant="ghost" disabled={isPending} onClick={dismiss}>
          {t('dismiss')}
        </Button>
      </div>
    </CardRow>
  )
}
