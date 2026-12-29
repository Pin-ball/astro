'use client'

import { ProjectIcon } from '@src/components/icons/ProjectIcon'
import type { ListItem } from '@src/components/list/ItemList'
import { ItemList } from '@src/components/list/ItemList'
import { compareNames } from '@src/domain/compareNames'
import type { ProjectSummary } from '@src/domain/project'
import { compareProjects } from '@src/domain/project'
import type { ProjectState } from '@src/domain/projectState'
import { PROJECT_STATES } from '@src/domain/projectState'
import { useTranslations } from 'next-intl'

type ProjectItem = ListItem & {
  readonly state: ProjectState
  readonly serviceNames: readonly string[]
}

export function ProjectList({ projects }: { projects: readonly ProjectSummary[] }) {
  const t = useTranslations()

  const items = projects.map(
    ({ description, ...project }): ProjectItem => ({
      ...project,
      subtitle: description,
      searchText: `${project.name} ${description}`,
      tile: <ProjectIcon name={project.name} />,
    }),
  )

  const serviceNames = [...new Set(items.flatMap((item) => item.serviceNames))].toSorted(
    (first, second) => first.localeCompare(second),
  )

  return (
    <ItemList
      name="projects"
      items={items}
      filters={[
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
          key: 'state',
          label: t('Projects.state'),
          compare: compareProjects,
          groupOf: ({ state }) => t(`States.${state}`),
        },
        {
          key: 'name',
          label: t('List.sortByName'),
          compare: compareNames,
        },
        {
          key: 'services',
          label: t('Projects.serviceCount'),
          compare: (first, second) =>
            second.serviceNames.length - first.serviceNames.length || compareNames(first, second),
        },
      ]}
      badgeOf={({ state }, sort) =>
        sort.key === 'state' || state === 'active' ? undefined : t(`States.${state}`)
      }
    />
  )
}
