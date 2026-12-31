import { attachVariable, detachVariable } from '@src/actions/questions'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { useUsageLabel } from '@src/components/services/useUsageLabel'
import type { ProjectLink, VariableQuestion } from '@src/domain/project'
import { resourceName } from '@src/domain/project'
import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { Ref } from 'react'
import { BranchSelect } from './BranchSelect'

type QuestionAnswersProps = {
  readonly question: VariableQuestion
  readonly links: readonly ProjectLink[]
  readonly selectRef: Ref<HTMLDivElement>
  readonly onOther: () => void
}

const OTHER_SERVICE = 'other'

export function QuestionAnswers({ question, links, selectRef, onOther }: QuestionAnswersProps) {
  const t = useTranslations()
  const labelOfUsage = useUsageLabel()
  const notify = useNotify()
  const { send, isPending } = useRequest()

  const options = links.map((link) => ({
    value: link.id,
    label: link.service.name,
    icon: <ServiceIcon service={link.service} size="small" />,
    hint: [labelOfUsage(link.usage.value), resourceName(link)].filter(Boolean).join(' · '),
  }))

  function choose(value: string): void {
    if (value === OTHER_SERVICE) {
      onOther()
      return
    }

    const link = links.find(({ id }) => id === value)
    if (!link) return

    send(() => attachVariable({ id: question.id, projectServiceId: value }), {
      onDone: () =>
        notify(
          t('Questions.linked', { variable: question.signal, service: link.service.name }),
          () => detachVariable(question.id),
        ),
    })
  }

  return (
    <BranchSelect
      label={t('Questions.choose')}
      accessibleLabel={t('Questions.chooseFor', { variable: question.signal })}
      options={[...options, { value: OTHER_SERVICE, label: t('Questions.other'), icon: <Plus /> }]}
      isPending={isPending}
      triggerRef={selectRef}
      onChoose={choose}
    />
  )
}
