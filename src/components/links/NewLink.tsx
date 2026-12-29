import { addLinks } from '@src/actions/links'
import { Card } from '@src/components/detail/Card'
import { CardRow } from '@src/components/detail/CardRow'
import type { Project } from '@src/domain/project'
import type { KnownService } from '@src/domain/service'
import { useTranslations } from 'next-intl'
import { NewLinkForm } from './NewLinkForm'
import { useNewLinkDraft } from './useNewLinkDraft'

type NewLinkProps = {
  readonly project: Project
  readonly services: readonly KnownService[]
}

export function NewLink({ project, services }: NewLinkProps) {
  const t = useTranslations('Links')
  const draft = useNewLinkDraft(`projects/${project.id}`)

  return (
    <div className="mb-3">
      <Card>
        <CardRow>
          <NewLinkForm
            services={services}
            draft={draft}
            submitLabel={t('link')}
            resourceField="projects.0.resource"
            messageOf={(service) => t('linked', { service })}
            save={({ resource, ...values }) =>
              addLinks({ ...values, projects: [{ projectId: project.id, resource }] })
            }
          />
        </CardRow>
      </Card>
    </div>
  )
}
