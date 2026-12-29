import type { Graph } from '@src/domain/graph/buildGraph'
import type { Highlight } from '@src/domain/graph/emphasis'
import { usedServiceIds } from '@src/domain/graph/impact'
import { useTranslations } from 'next-intl'

type MapSentenceProps = {
  readonly graph: Graph
  readonly focusedId: string | undefined
  readonly highlight: Highlight | null
}

export function MapSentence({ graph, focusedId, highlight }: MapSentenceProps) {
  const t = useTranslations('Map')
  const project = graph.projects.find(({ id }) => id === focusedId)
  const service = graph.services.find(({ id }) => id === focusedId)

  function describe(): string {
    if (service) {
      return t('serviceImpact', { service: service.name, count: service.projectCount })
    }

    if (project) {
      return t('projectUse', {
        project: project.name,
        count: usedServiceIds(graph, project.id).length,
      })
    }

    return highlight === null ? t('hint') : t(`highlightHints.${highlight}`)
  }

  return <p className="text-muted-foreground truncate text-[13px]">{describe()}</p>
}
