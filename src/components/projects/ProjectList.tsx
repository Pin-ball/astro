'use client'

import { compareNames } from '@src/domain/compareNames'
import { activeLinks } from '@src/domain/link'
import type { Project } from '@src/domain/project'
import { compareProjects } from '@src/domain/project'
import type { ProjectState } from '@src/domain/projectState'
import { PROJECT_STATES } from '@src/domain/projectState'
import { useTranslations } from 'next-intl'
import { ProjectIcon } from '../icons/ProjectIcon'
import type { ListItem } from '../list/ItemList'
import { ItemList } from '../list/ItemList'

type ProjectItem = ListItem & {
  readonly state: ProjectState
  readonly serviceNames: ReadonlySet<string>
}

export function ProjectList({ projects }: { projects: readonly Project[] }) {
  const t = useTranslations()

  const items = projects.map((project): ProjectItem => {
    const subtitle = project.description.value ?? ''

    return {
      id: project.id,
      name: project.name,
      subtitle,
      searchText: `${project.name} ${subtitle}`,
      tile: <ProjectIcon name={project.name} />,
      state: project.state,
      serviceNames: new Set(activeLinks(project.links).map(({ service }) => service.name)),
    }
  })

  const serviceNames = [...new Set(items.flatMap((item) => [...item.serviceNames]))].toSorted(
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
          matches: (item, value) => item.serviceNames.has(value),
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
            second.serviceNames.size - first.serviceNames.size || compareNames(first, second),
        },
      ]}
      badgeOf={({ state }, sort) =>
        sort.key === 'state' || state === 'active' ? undefined : t(`States.${state}`)
      }
    />
  )
}
