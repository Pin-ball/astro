import { useActionDescription } from '@src/components/attention/useActionDescription'
import { ProjectIcon } from '@src/components/icons/ProjectIcon'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { Tile } from '@src/components/ui/Tile'
import type { RequiredAction } from '@src/domain/attention'
import { listKeywords, projectsOf } from '@src/domain/attention'
import type { ProjectSummary } from '@src/domain/project'
import type { ServiceSummary } from '@src/domain/service'
import { PATHS } from '@src/paths'
import { CircleUser, Folder, GitBranch, Inbox, Layers, Network, Plug, SunMoon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { CommandProvider } from './CommandProvider'
import type { Place } from './searchEntries'

type CommandsProps = {
  readonly actions: readonly RequiredAction[]
  readonly projects: readonly ProjectSummary[]
  readonly services: readonly ServiceSummary[]
  readonly hasRepositories: boolean
  readonly children: ReactNode
}

export function Commands({
  actions,
  projects,
  services,
  hasRepositories,
  children,
}: CommandsProps) {
  const t = useTranslations()
  const describeAction = useActionDescription()

  const pages = [
    { href: PATHS.toDo.list, title: t('Sidebar.toDo'), icon: <Inbox /> },
    { href: PATHS.projects.list, title: t('Sidebar.projects'), icon: <Folder /> },
    { href: PATHS.services.list, title: t('Sidebar.services'), icon: <Layers /> },
    { href: PATHS.map.overview, title: t('Sidebar.map'), icon: <Network /> },
    {
      href: PATHS.settings.repositories,
      title: t('Settings.repositories'),
      icon: <GitBranch />,
    },
    { href: PATHS.settings.connectors, title: t('Settings.connectors'), icon: <Plug /> },
    { href: PATHS.settings.appearance, title: t('Settings.appearance'), icon: <SunMoon /> },
    { href: PATHS.settings.account, title: t('Settings.account'), icon: <CircleUser /> },
  ]

  const places: Place[] = [
    ...actions.map((action): Place => {
      const { icon, title, detail } = describeAction(action)
      const projectNames = projectsOf(action).map(({ name }) => name)
      const href = PATHS.toDo.detail(action.id)

      return {
        id: href,
        group: 'toDo',
        title,
        keywords: [...new Set([detail, ...projectNames, ...listKeywords(action)])].join(' '),
        hint: projectNames.join(', '),
        icon: (
          <Tile size="small" color={`var(--${action.level})`}>
            {icon}
          </Tile>
        ),
        href,
      }
    }),
    ...projects.map(({ id, name, description, look }): Place => {
      const href = PATHS.projects.detail(id)

      return {
        id: href,
        group: 'projects',
        title: name,
        keywords: description,
        icon: <ProjectIcon look={look} size="small" />,
        href,
      }
    }),
    ...services.map((service): Place => {
      const href = PATHS.services.detail(service.id)

      return {
        id: href,
        group: 'services',
        title: service.name,
        icon: <ServiceIcon service={service} size="small" />,
        href,
      }
    }),
    ...pages.map((page): Place => ({ ...page, id: page.href, group: 'pages' })),
  ]

  return (
    <CommandProvider places={places} hasRepositories={hasRepositories}>
      {children}
    </CommandProvider>
  )
}
