import { dismissVariable, linkVariable, reopenVariable } from '@src/actions/questions'
import { CardRow } from '@src/components/detail/CardRow'
import { useFocusOnClose } from '@src/components/forms/useFocusOnClose'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { IconButton } from '@src/components/ui/IconButton'
import type { ProjectLink, VariableQuestion } from '@src/domain/project'
import type { KnownService } from '@src/domain/service'
import { suggestLinks } from '@src/domain/suggestLinks'
import { EyeOff, Layers, ScanSearch } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { EvidenceLink } from './EvidenceLink'
import { EvidenceRow } from './EvidenceRow'
import { LinkBranch } from './LinkBranch'
import { LinkBranches } from './LinkBranches'
import { NewLinkForm } from './NewLinkForm'
import { QuestionAnswers } from './QuestionAnswers'
import { QuestionTile } from './QuestionTile'
import { useNewLinkDraft } from './useNewLinkDraft'

type OpenQuestionProps = {
  readonly question: VariableQuestion
  readonly links: readonly ProjectLink[]
  readonly services: readonly KnownService[]
}

export function OpenQuestion({ question, links, services }: OpenQuestionProps) {
  const t = useTranslations()
  const notify = useNotify()
  const draft = useNewLinkDraft(`questions/${question.id}`)
  const selectRef = useFocusOnClose<HTMLDivElement>(draft.isOpen)
  const { send, isPending } = useRequest()
  const { id, signal: variable, file } = question

  const evidence = (
    <EvidenceRow source={file}>
      <EvidenceLink evidence={question} />
    </EvidenceRow>
  )

  function dismiss(): void {
    send(() => dismissVariable(id), {
      onDone: () => notify(t('Questions.dismissed', { variable }), () => reopenVariable(id)),
    })
  }

  if (draft.isOpen) {
    return (
      <CardRow>
        <NewLinkForm
          services={services}
          draft={draft}
          submitLabel={t('Questions.link')}
          messageOf={(service) => t('Questions.linked', { variable, service })}
          save={(values) => linkVariable({ id, ...values })}
        >
          <div className="text-xs">{evidence}</div>
        </NewLinkForm>
      </CardRow>
    )
  }

  return (
    <li>
      <div className="flex min-h-14.5 items-center gap-3.5 px-4 py-2.5">
        <QuestionTile />
        <h3 className="min-w-0 flex-1 font-mono text-[13px] font-medium wrap-anywhere">
          {variable}
        </h3>
        <IconButton
          label={t('Questions.dismiss', { variable })}
          disabled={isPending}
          onClick={dismiss}
        >
          <EyeOff />
        </IconButton>
      </div>
      <LinkBranches>
        <LinkBranch icon={<Layers />} label={t('Questions.service')} isIncomplete>
          <QuestionAnswers
            question={question}
            links={suggestLinks(variable, links)}
            selectRef={selectRef}
            onOther={draft.open}
          />
        </LinkBranch>
        <LinkBranch icon={<ScanSearch />} label={t('Links.evidenceBranch')}>
          {evidence}
        </LinkBranch>
      </LinkBranches>
    </li>
  )
}
