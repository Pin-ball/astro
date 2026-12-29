import { PendingDetail } from '@src/components/layout/PendingDetail'
import { SplitLink } from '@src/components/layout/SplitLink'
import { useSplitNavigation } from '@src/components/layout/SplitNavigation'
import { FilterChips } from '@src/components/list/FilterChips'
import { FilterMenu } from '@src/components/list/FilterMenu'
import { keepOfferedValues, toggleFilterValue } from '@src/components/list/selectItems'
import { useUsageFilter } from '@src/components/services/useUsageFilter'
import { EmptyState } from '@src/components/ui/EmptyState'
import { TextTooltip } from '@src/components/ui/TextTooltip'
import { useListSettings } from '@src/components/workspace/useListSettings'
import { useWorkspace } from '@src/components/workspace/WorkspaceProvider'
import type { Graph } from '@src/domain/graph/buildGraph'
import { filterGraph } from '@src/domain/graph/buildGraph'
import type { Highlight } from '@src/domain/graph/emphasis'
import { highlightGraph } from '@src/domain/graph/emphasis'
import { cn } from '@src/lib/cn'
import { PATHS } from '@src/paths'
import { X } from 'lucide-react'
import { useSelectedLayoutSegments } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { HighlightMenu } from './HighlightMenu'
import { MapCanvas } from './MapCanvas'
import { MapSentence } from './MapSentence'

type MapPanesProps = {
  readonly graph: Graph
  readonly children: ReactNode
}

function idOf(href: string): string | undefined {
  return href === PATHS.map.overview ? undefined : href.split('/').at(-1)
}

export function MapPanes({ graph, children }: MapPanesProps) {
  const t = useTranslations()
  const [, currentId] = useSelectedLayoutSegments()
  const { pendingHref } = useSplitNavigation()
  const [pointedId, setPointedId] = useState<string>()
  const { settings, change } = useListSettings('map')
  const { highlight: chosenHighlight, setHighlight } = useWorkspace()

  const usageFilter = useUsageFilter(graph.services)
  const filters = [usageFilter]
  const chosenValues = keepOfferedValues(filters, settings.filters)
  const chosenUsages = chosenValues[usageFilter.key] ?? []
  const visibleGraph = filterGraph(graph, chosenUsages)

  const countOf = (highlight: Highlight): number => highlightGraph(visibleGraph, highlight).count
  const highlight =
    chosenHighlight !== null && countOf(chosenHighlight) > 0 ? chosenHighlight : null

  const openId = pendingHref === null ? currentId : idOf(pendingHref)
  const isVisible = (id: string | undefined): boolean =>
    [...visibleGraph.projects, ...visibleGraph.services].some((item) => item.id === id)
  const selectedId = isVisible(openId) ? openId : undefined
  const shownPointedId = isVisible(pointedId) ? pointedId : undefined

  return (
    <div
      className={cn(
        'grid h-full min-h-0',
        openId !== undefined && 'tablet:grid-cols-[minmax(0,1fr)_clamp(380px,38%,620px)]',
      )}
    >
      <section
        aria-label={t('Map.title')}
        className="max-tablet:hidden flex min-h-0 min-w-0 flex-col"
      >
        <header className="flex items-center gap-1 py-3.5 pr-4 pl-5">
          <div className="min-w-0 flex-1">
            <h1 className="text-lg leading-6 font-semibold tracking-tight">{t('Map.title')}</h1>
            <MapSentence
              graph={graph}
              focusedId={shownPointedId ?? selectedId}
              highlight={highlight}
            />
          </div>
          <HighlightMenu current={highlight} countOf={countOf} onChange={setHighlight} />
          <FilterMenu
            filters={filters}
            chosenValues={chosenValues}
            countOf={({ matches }, value) =>
              graph.services.filter((service) => matches(service, value)).length
            }
            onToggle={({ key }, value) =>
              change({ filters: toggleFilterValue(chosenValues, key, value) })
            }
          />
        </header>
        {chosenUsages.length > 0 && (
          <FilterChips
            filters={filters}
            chosenValues={chosenValues}
            visibleCount={visibleGraph.services.length}
            totalCount={graph.services.length}
            onRemove={() => change({ filters: {} })}
          />
        )}
        <div className="min-h-0 flex-1 border-t">
          <MapCanvas
            graph={visibleGraph}
            selectedId={selectedId}
            pointedId={shownPointedId}
            highlight={highlight}
            onPoint={setPointedId}
            onLeave={(id) => setPointedId((current) => (current === id ? undefined : current))}
          />
        </div>
      </section>
      {openId === undefined ? (
        <div className="tablet:hidden">
          <EmptyState title={t('Map.tooNarrow')} description={t('Map.tooNarrowDescription')} />
        </div>
      ) : (
        <div className="tablet:border-l relative min-h-0 min-w-0">
          <PendingDetail>{children}</PendingDetail>
          <TextTooltip label={t('Map.close')}>
            <SplitLink
              href={PATHS.map.overview}
              aria-label={t('Map.close')}
              className="text-muted-foreground hover:bg-accent hover:text-foreground max-tablet:hidden absolute top-1.5 right-1.5 z-20 grid size-7.5 place-items-center rounded-md"
            >
              <X className="size-4" />
            </SplitLink>
          </TextTooltip>
        </div>
      )}
    </div>
  )
}
