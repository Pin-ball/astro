import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { CardRow } from '@src/components/detail/CardRow'
import { ProjectIcon } from '@src/components/icons/ProjectIcon'
import { compareNames } from '@src/domain/compareNames'
import type { Service } from '@src/domain/service'
import { countDependentProjects, dependentLinks } from '@src/domain/service'
import { PATHS } from '@src/paths'
import { ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'

export function DependentProjects({ service }: { service: Service }) {
  const t = useTranslations()
  const links = dependentLinks(service.links).toSorted((first, second) =>
    compareNames(first.project, second.project),
  )

  return (
    <Block title={t('Services.usedBy')} count={countDependentProjects(service.links)}>
      {links.length === 0 ? (
        <p className="text-muted-foreground">{t('Services.unused')}</p>
      ) : (
        <Card>
          {links.map(({ id, project, usage, resource, environment }) => (
            <CardRow key={id} href={PATHS.projects.detail(project.id)}>
              <ProjectIcon name={project.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{project.name}</span>
                <span className="text-muted-foreground block truncate text-[13px]">
                  {[
                    resource.value,
                    usage.value ? t(`Usages.${usage.value}`) : t('Links.unknownUsage'),
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </span>
              {environment.value && environment.value !== 'all' && (
                <span className="text-muted-foreground text-[13px]">
                  {t(`Environments.${environment.value}`)}
                </span>
              )}
              <ChevronRight className="text-ring size-4 shrink-0" />
            </CardRow>
          ))}
        </Card>
      )}
    </Block>
  )
}
