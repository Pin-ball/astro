import { AdvisoryCount } from '@src/components/security/AdvisoryCount'
import { Tile } from '@src/components/ui/Tile'
import type { RequiredAction } from '@src/domain/attention'
import { environmentOf, packagesOf, projectsOf } from '@src/domain/attention'
import { countAdvisories } from '@src/domain/security'
import type { SetAside, SortedActions } from '@src/domain/setAside'
import { useTranslations } from 'next-intl'
import { DevelopmentTag } from './DevelopmentTag'
import { ToDoList } from './ToDoList'
import { useActionDescription } from './useActionDescription'
import { useSetAsideDescription } from './useSetAsideDescription'

const MAX_NAMED_PROJECTS = 3

function listKeywords(action: RequiredAction): string[] {
  return packagesOf(action).flatMap(({ name, advisories }) => [
    name,
    ...advisories.flatMap(({ id, cve }) => (cve ? [id, cve] : [id])),
  ])
}

export function ToDoPane({ pending, setAside: setAsideActions }: SortedActions) {
  const t = useTranslations()
  const describeAction = useActionDescription()
  const describeSetAside = useSetAsideDescription()

  function describePlace(names: readonly string[]): string {
    return names.length > MAX_NAMED_PROJECTS
      ? t('Map.projectCount', { count: names.length })
      : names.join(', ')
  }

  function createItem(action: RequiredAction, setAside?: SetAside) {
    const { icon, title, detail } = describeAction(action)
    const projects = projectsOf(action).map(({ id, name }) => ({ id, name }))
    const names = projects.map(({ name }) => name)
    const place = describePlace(names)
    const environment = environmentOf(action)
    const summary = setAside ? describeSetAside(setAside) : detail

    return {
      id: action.id,
      name: title,
      subtitle: (
        <>
          <span className="text-foreground">{place}</span>
          {place && summary && ' · '}
          {summary}
        </>
      ),
      searchText: [...new Set([title, detail, ...names, ...listKeywords(action)])].join(' '),
      tile: <Tile color={`var(--${action.level})`}>{icon}</Tile>,
      level: action.level,
      mark: action.kind === 'dependencyUpdate' && (
        <>
          {environment === 'development' && <DevelopmentTag />}
          <AdvisoryCount count={countAdvisories(packagesOf(action))} />
        </>
      ),
      environment,
      projects,
    }
  }

  return (
    <ToDoList
      items={pending.map((action) => createItem(action))}
      setAsideItems={setAsideActions.map(({ action, setAside }) => createItem(action, setAside))}
    />
  )
}
