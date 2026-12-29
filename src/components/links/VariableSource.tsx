import type { VariableQuestion } from '@src/domain/project'
import { useTranslations } from 'next-intl'
import { EvidenceSource } from './EvidenceSource'

export function VariableSource({ question }: { question: VariableQuestion }) {
  const t = useTranslations('Questions')

  return (
    <div>
      <p className="font-medium wrap-anywhere">{t('ask', { variable: question.signal })}</p>
      <div className="text-muted-foreground text-xs">
        <EvidenceSource evidence={question} />
      </div>
    </div>
  )
}
