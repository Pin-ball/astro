import { AdvisoryCount } from '@src/components/security/AdvisoryCount'
import { Tile } from '@src/components/ui/Tile'
import type { RequiredAction } from '@src/domain/attention'
import { environmentOf, listKeywords, packagesOf, projectsOf } from '@src/domain/attention'
import type { ActionNews } from '@src/domain/news'
import { countAdvisories } from '@src/domain/security'
import type { SetAside, SortedActions } from '@src/domain/setAside'
import { useTranslations } from 'next-intl'
import { DevelopmentTag } from './DevelopmentTag'
import { ToDoList } from './ToDoList'
import { useActionDescription } from './useActionDescription'
import { useSetAsideDescription } from './useSetAsideDescription'

const MAX_NAMED_PROJECTS = 3

type ToDoPaneProps = SortedActions & {
  readonly news: ReadonlyMap<string, ActionNews>
}

export function ToDoPane({
  pending,
  setAside: setAsideActions,
  foundAgainIds,
  news,
}: ToDoPaneProps) {
  const t = useTranslations()
  const describeAction = useActionDescription()
  const describeSetAside = useSetAsideDescription()

  function describePlace(names: readonly string[]): string {
    return names.length > MAX_NAMED_PROJECTS
      ? t('Map.projectCount', { count: names.length })
      : names.join(', ')
  }

  function describeStatus(id: string): string | null {
    if (foundAgainIds.includes(id)) return t('SetAside.stillThere')

    const actionNews = news.get(id)
    if (!actionNews) return null

    return actionNews.kind === 'newAction'
      ? t('ToDo.newAction')
      : t('ToDo.newFlaws', { count: actionNews.count })
  }

  function createItem(action: RequiredAction, setAside?: SetAside) {
    const { icon, title, detail } = describeAction(action)
    const projects = projectsOf(action).map(({ id, name }) => ({ id, name }))
    const names = projects.map(({ name }) => name)
    const place = describePlace(names)
    const environment = environmentOf(action)
    const status = describeStatus(action.id)
    const summary = setAside ? describeSetAside(setAside) : detail

    return {
      id: action.id,
      name: title,
      subtitle: (
        <>
          {status && `${status} · `}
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
      isHandled: setAside !== undefined && setAside.handledAt !== null,
    }
  }

  return (
    <ToDoList
      items={pending.map((action) => createItem(action))}
      setAsideItems={setAsideActions.map(({ action, setAside }) => createItem(action, setAside))}
    />
  )
}
