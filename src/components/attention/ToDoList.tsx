'use client'

import type { ListItem } from '@src/components/list/ItemList'
import { ItemList } from '@src/components/list/ItemList'
import { SeverityTag } from '@src/components/security/SeverityTag'
import type { ActionEnvironment, ActionProject, Level } from '@src/domain/attention'
import { ACTION_ENVIRONMENTS, compareLevels, LEVELS } from '@src/domain/attention'
import { compareNames } from '@src/domain/compareNames'
import { useTranslations } from 'next-intl'
import { Fragment } from 'react'
import { SetAsideList } from './SetAsideList'

type ToDoItem = ListItem & {
  readonly level: Level
  readonly environment: ActionEnvironment
  readonly projects: readonly Pick<ActionProject, 'id' | 'name'>[]
  readonly isHandled: boolean
}

type ToDoListProps = {
  readonly items: readonly ToDoItem[]
  readonly setAsideItems: readonly ToDoItem[]
}

export function ToDoList({ items, setAsideItems }: ToDoListProps) {
  const t = useTranslations()
  const projects = new Map(
    items.flatMap((item) => item.projects).map((project) => [project.id, project]),
  )

  function groupName({ projects: [project, ...otherProjects] }: ToDoItem): string {
    if (!project) return t('ToDo.noProject')

    return otherProjects.length > 0 ? t('ToDo.severalProjects') : project.name
  }

  return (
    <ItemList
      name="toDo"
      items={items}
      filters={[
        {
          key: 'level',
          label: t('ToDo.level'),
          options: LEVELS.map((level) => ({ value: level, label: t(`Severities.${level}`) })),
          matches: ({ level }, value) => level === value,
        },
        {
          key: 'environment',
          label: t('Links.environment'),
          options: ACTION_ENVIRONMENTS.map((environment) => ({
            value: environment,
            label: t(`Environments.${environment}`),
          })),
          matches: ({ environment }, value) => environment === value,
        },
        {
          key: 'project',
          label: t('ToDo.project'),
          options: [...projects.values()]
            .toSorted(compareNames)
            .map(({ id, name }) => ({ value: id, label: name })),
          matches: (item, value) => item.projects.some(({ id }) => id === value),
        },
      ]}
      sorts={[
        {
          key: 'level',
          label: t('ToDo.level'),
          compare: compareLevels,
          groupOf: ({ level }) => t(`Severities.${level}`),
        },
        {
          key: 'project',
          label: t('ToDo.project'),
          compare: (first, second) =>
            compareNames({ name: groupName(first) }, { name: groupName(second) }),
          groupOf: groupName,
        },
      ]}
      badgeOf={({ level }, sort) => sort.key !== 'level' && <SeverityTag severity={level} />}
      secondary={{
        items: setAsideItems,
        render: (visibleItems, isSearched) => (
          <Fragment key={String(isSearched)}>
            <SetAsideList
              title={t('SetAside.handledTitle')}
              items={visibleItems.filter(({ isHandled }) => isHandled)}
              isSearched={isSearched}
            />
            <SetAsideList
              title={t('SetAside.title')}
              items={visibleItems.filter(({ isHandled }) => !isHandled)}
              isSearched={isSearched}
            />
          </Fragment>
        ),
      }}
    />
  )
}
