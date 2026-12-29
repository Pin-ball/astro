import { Collapsible } from '@base-ui/react/collapsible'
import type { ProjectLink, VariableQuestion } from '@src/domain/project'
import type { KnownService } from '@src/domain/service'
import { ChevronDown, CircleQuestionMark } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { OpenQuestion } from './OpenQuestion'
import { useHasNewLinkDraft } from './useNewLinkDraft'

type OpenQuestionsProps = {
  readonly questions: readonly VariableQuestion[]
  readonly links: readonly ProjectLink[]
  readonly services: readonly KnownService[]
}

export function OpenQuestions({ questions, links, services }: OpenQuestionsProps) {
  const t = useTranslations('Questions')
  const hasDraft = useHasNewLinkDraft(questions.map(({ id }) => `questions/${id}` as const))

  return (
    <li className="bg-hover/50">
      <Collapsible.Root defaultOpen={hasDraft}>
        <Collapsible.Trigger className="group hover:bg-hover flex min-h-11 w-full items-center gap-3.5 px-4 py-2.5 text-left -outline-offset-2">
          <CircleQuestionMark className="mx-2 size-4 shrink-0" />
          <span className="shrink-0 font-medium">{t('title', { count: questions.length })}</span>
          <span className="text-muted-foreground min-w-0 flex-1 truncate text-right font-mono text-xs group-data-panel-open:invisible">
            {questions.map(({ signal }) => signal).join(', ')}
          </span>
          <ChevronDown className="text-muted-foreground size-4 shrink-0 transition-transform group-data-panel-open:rotate-180" />
        </Collapsible.Trigger>
        <Collapsible.Panel>
          <ul className="divide-divider border-divider divide-y border-t">
            {questions.map((question) => (
              <OpenQuestion
                key={question.id}
                question={question}
                links={links}
                services={services}
              />
            ))}
          </ul>
        </Collapsible.Panel>
      </Collapsible.Root>
    </li>
  )
}
