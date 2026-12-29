import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import type { VariableQuestion } from '@src/domain/project'
import { useTranslations } from 'next-intl'
import { DismissedQuestion } from './DismissedQuestion'

type DismissedQuestionsProps = {
  readonly questions: readonly VariableQuestion[]
}

export function DismissedQuestions({ questions }: DismissedQuestionsProps) {
  const t = useTranslations('Questions')
  const dismissedQuestions = questions.filter(({ isDismissed }) => isDismissed)
  if (dismissedQuestions.length === 0) return null

  return (
    <Block title={t('outOfScope')} count={dismissedQuestions.length}>
      <Card>
        {dismissedQuestions.map((question) => (
          <DismissedQuestion key={question.id} question={question} />
        ))}
      </Card>
    </Block>
  )
}
