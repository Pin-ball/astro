'use client'

import { ProjectIcon } from '@src/components/icons/ProjectIcon'
import { AddItemLink } from '@src/components/list/AddItemLink'
import type { ListItem } from '@src/components/list/ItemList'
import { ItemList } from '@src/components/list/ItemList'
import { SeverityCount } from '@src/components/security/SeverityCount'
import { Tag } from '@src/components/ui/Tag'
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
}

export function ProjectList({ projects }: { projects: readonly ProjectSummary[] }) {
  const t = useTranslations()

  const items = projects.map(
    ({ description, look, severity, vulnerableDependencyCount, ...project }): ProjectItem => ({
      ...project,
      subtitle: description,
      searchText: `${project.name} ${description}`,
      tile: <ProjectIcon look={look} />,
      mark: severity && <SeverityCount severity={severity} count={vulnerableDependencyCount} />,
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
