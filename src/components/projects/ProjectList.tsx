'use client'

import { ToDoCount } from '@src/components/attention/ToDoCount'
import { ProjectIcon } from '@src/components/icons/ProjectIcon'
import { AddItemLink } from '@src/components/list/AddItemLink'
import type { ListItem } from '@src/components/list/ItemList'
import { ItemList } from '@src/components/list/ItemList'
import { Tag } from '@src/components/ui/Tag'
import type { ActionSummary } from '@src/domain/actionSummary'
import { compareToDo } from '@src/domain/actionSummary'
import { LEVELS } from '@src/domain/attention'
import { compareNames } from '@src/domain/compareNames'
import type { ProjectSummary } from '@src/domain/project'
import { compareProjects } from '@src/domain/project'
import type { ProjectState } from '@src/domain/projectState'
import { PROJECT_STATES } from '@src/domain/projectState'
import { PATHS } from '@src/paths'
import { useTranslations } from 'next-intl'

type ProjectItem = ListItem & {
  readonly state: ProjectState
  readonly serviceNames: readonly string[]
  readonly toDo: ActionSummary | null
}

export function ProjectList({ projects }: { projects: readonly ProjectSummary[] }) {
  const t = useTranslations()

  const items = projects.map(
    ({ description, look, ...project }): ProjectItem => ({
      ...project,
      subtitle: description,
      searchText: `${project.name} ${description}`,
      tile: <ProjectIcon look={look} />,
      mark: project.toDo && <ToDoCount {...project.toDo} />,
    }),
  )

  const serviceNames = [...new Set(items.flatMap((item) => item.serviceNames))].toSorted(
    (first, second) => first.localeCompare(second),
  )

  return (
    <ItemList
      name="projects"
      action={<AddItemLink href={PATHS.projects.new} label={t('Projects.add')} />}
      items={items}
      filters={[
        {
          key: 'level',
          label: t('ToDo.level'),
          options: LEVELS.map((level) => ({ value: level, label: t(`Severities.${level}`) })),
          matches: ({ toDo }, value) => toDo?.level === value,
        },
        {
          key: 'state',
          label: t('Projects.state'),
          options: PROJECT_STATES.map((state) => ({
            value: state,
            label: t(`States.${state}`),
          })),
          matches: ({ state }, value) => state === value,
        },
        {
          key: 'service',
          label: t('Projects.service'),
          options: serviceNames.map((name) => ({ value: name, label: name })),
          matches: (item, value) => item.serviceNames.includes(value),
        },
      ]}
      sorts={[
        {
          key: 'name',
          label: t('List.sortByName'),
          compare: compareNames,
        },
        {
          key: 'level',
          label: t('ToDo.level'),
          compare: compareToDo,
          groupOf: ({ toDo }) => t(toDo ? `Severities.${toDo.level}` : 'ToDo.none'),
        },
        {
          key: 'state',
          label: t('Projects.state'),
          compare: compareProjects,
          groupOf: ({ state }) => t(`States.${state}`),
        },
      ]}
      badgeOf={({ state }, sort) =>
        sort.key === 'state' || state === 'active' ? undefined : <Tag>{t(`States.${state}`)}</Tag>
      }
    />
  )
}
