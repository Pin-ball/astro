import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import type { VariableQuestion } from '@src/domain/project'
import type { KnownService } from '@src/domain/service'
import { useTranslations } from 'next-intl'
import { OpenQuestion } from './OpenQuestion'

type OpenQuestionsProps = {
  readonly questions: readonly VariableQuestion[]
  readonly services: readonly KnownService[]
}

export function OpenQuestions({ questions, services }: OpenQuestionsProps) {
  const t = useTranslations('Questions')
  const openQuestions = questions.filter(({ isDismissed }) => !isDismissed)
  if (openQuestions.length === 0) return null

  return (
    <Block title={t('title')} count={openQuestions.length}>
      <Card>
        {openQuestions.map((question) => (
          <OpenQuestion key={question.id} question={question} services={services} />
        ))}
      </Card>
    </Block>
  )
}
