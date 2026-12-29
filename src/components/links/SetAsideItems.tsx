import { Collapsible } from '@base-ui/react/collapsible'
import { Card } from '@src/components/detail/Card'
import type { ProjectLink, VariableQuestion } from '@src/domain/project'
import { ChevronDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { DismissedQuestion } from './DismissedQuestion'
import { RejectedLink } from './RejectedLink'

type SetAsideItemsProps = {
  readonly links: readonly ProjectLink[]
  readonly questions: readonly VariableQuestion[]
}

export function SetAsideItems({ links, questions }: SetAsideItemsProps) {
  const t = useTranslations('Links')
  const count = links.length + questions.length
  if (count === 0) return null

  return (
    <Collapsible.Root render={<section className="mt-8" />}>
      <h2 className="mb-2">
        <Collapsible.Trigger className="group text-muted-foreground hover:text-foreground flex min-h-8 items-center gap-2">
          <span className="font-semibold">{t('setAside')}</span>
          <span className="text-[13px]">{count}</span>
          <ChevronDown className="size-4 transition-transform group-data-panel-open:rotate-180" />
        </Collapsible.Trigger>
      </h2>
      <Collapsible.Panel>
        <Card>
          {links.map((link) => (
            <RejectedLink key={link.id} link={link} />
          ))}
          {questions.map((question) => (
            <DismissedQuestion key={question.id} question={question} />
          ))}
        </Card>
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}
