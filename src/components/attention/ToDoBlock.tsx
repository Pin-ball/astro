import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { isStandalone, listProjectActions } from '@src/domain/attention'
import type { Project } from '@src/domain/project'
import { useNow, useTranslations } from 'next-intl'
import { ProjectActionRow } from './ProjectActionRow'

type ToDoBlockProps = {
  readonly project: Project
  readonly decidedIds: readonly string[]
}

export function ToDoBlock({ project, decidedIds }: ToDoBlockProps) {
  const t = useTranslations('ToDo')
  const actions = listProjectActions(project, useNow())
    .filter(isStandalone)
    .filter(({ id }) => !decidedIds.includes(id))
  if (actions.length === 0) return null

  return (
    <Block title={t('title')} count={actions.length}>
      <Card>
        {actions.map((action) => (
          <ProjectActionRow key={action.id} action={action} />
        ))}
      </Card>
    </Block>
  )
}
