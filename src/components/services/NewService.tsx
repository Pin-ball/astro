'use client'

import { addLinks } from '@src/actions/links'
import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { CardRow } from '@src/components/detail/CardRow'
import { Detail } from '@src/components/detail/Detail'
import { EditableHeader } from '@src/components/detail/EditableHeader'
import { FormButtons } from '@src/components/forms/FormButtons'
import { useFocusOnMount } from '@src/components/forms/useFocusOnMount'
import { useNavigateWhileMounted } from '@src/components/forms/useNavigateWhileMounted'
import { useNotify } from '@src/components/forms/useNotify'
import { useSubmission } from '@src/components/forms/useSubmission'
import { ProjectIcon } from '@src/components/icons/ProjectIcon'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { IconButton } from '@src/components/ui/IconButton'
import { MultiSelectField } from '@src/components/ui/MultiSelectField'
import { SelectField } from '@src/components/ui/SelectField'
import { TextField } from '@src/components/ui/TextField'
import { useDraft } from '@src/components/workspace/useDraft'
import type { ProjectLook } from '@src/domain/projectLook'
import type { KnownService } from '@src/domain/service'
import type { Usage } from '@src/domain/usage'
import { PATHS } from '@src/paths'
import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { ServiceNameField } from './ServiceNameField'
import { useServiceChoice } from './useServiceChoice'

type LinkableProject = {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly look: ProjectLook
  readonly links: readonly { readonly serviceName: string; readonly usage: Usage | null }[]
}

type NewServiceProps = {
  readonly services: readonly KnownService[]
  readonly projects: readonly LinkableProject[]
}

const ID_SEPARATOR = ','

const EMPTY_SERVICE = { name: '', usage: '', projectIds: '' }

export function NewService({ services, projects }: NewServiceProps) {
  const t = useTranslations()
  const navigate = useNavigateWhileMounted()
  const notify = useNotify()
  const formId = useId()
  const nameRef = useFocusOnMount<HTMLInputElement>()
  const { values, change, discard } = useDraft('services/new', EMPTY_SERVICE)
  const resources = useDraft<Readonly<Record<string, string>>>('services/new/resources', {})
  const { submit, isPending, errorOf, clearError } = useSubmission()
  const { service, usage, usageOptions } = useServiceChoice(services, values)

  function isLinked({ links }: LinkableProject): boolean {
    return links.some((link) => link.serviceName === service.name && link.usage === usage)
  }

  const chosenIds = values.projectIds.split(ID_SEPARATOR).filter(Boolean)
  const chosenProjects = chosenIds.flatMap((id) => projects.filter((project) => project.id === id))

  function chooseProjects(ids: readonly string[]): void {
    change({ projectIds: ids.join(ID_SEPARATOR) })
    clearError()
  }

  function close(): void {
    discard()
    resources.discard()
  }

  function save(): void {
    submit(
      () =>
        addLinks({
          name: values.name,
          usage,
          environment: 'all',
          projects: chosenProjects.map(({ id }) => ({
            projectId: id,
            resource: resources.values[id] ?? '',
          })),
        }),
      (serviceId) => {
        close()
        navigate(PATHS.services.detail(serviceId))
        notify(t('Services.linked', { name: values.name.trim(), count: chosenProjects.length }))
      },
    )
  }

  return (
    <Detail
      title={t('Services.add')}
      parent={{ href: PATHS.services.list, label: t('Services.title') }}
      footer={
        <FormButtons
          formId={formId}
          label={t('Services.submit')}
          isPending={isPending}
          onCancel={() => {
            close()
            navigate(PATHS.services.list)
          }}
        />
      }
    >
      <EditableHeader
        formId={formId}
        title={t('Services.add')}
        tile={<ServiceIcon service={service} size="large" />}
        facts={t('Links.manual')}
        onSubmit={save}
      >
        <ServiceNameField
          services={services}
          value={values.name}
          error={errorOf('name')}
          isTitle
          inputRef={nameRef}
          onChange={(name) => change({ name })}
        />
        <SelectField
          label={t('Links.usage')}
          options={usageOptions}
          value={usage}
          error={errorOf('usage')}
          onChange={(nextUsage) => change({ usage: nextUsage })}
        />
      </EditableHeader>
      <Block title={t('Services.usedBy')}>
        <Card>
          {chosenProjects.map((project, index) => (
            <CardRow key={project.id}>
              <ProjectIcon look={project.look} />
              <div className="min-w-0 flex-1">
                <span className="font-medium">{project.name}</span>
                <TextField
                  label={t('Services.resourceOf', { project: project.name })}
                  placeholder={t('Links.optionalResource')}
                  value={resources.values[project.id] ?? ''}
                  error={errorOf(`projects.${index}.resource`)}
                  form={formId}
                  className="mt-1 max-w-95"
                  onChange={(resource) => resources.change({ [project.id]: resource })}
                />
              </div>
              <IconButton
                label={t('Services.removeProject', { project: project.name })}
                onClick={() => chooseProjects(chosenIds.filter((id) => id !== project.id))}
              >
                <X />
              </IconButton>
            </CardRow>
          ))}
          <CardRow>
            <div className="-mx-2">
              <MultiSelectField
                label={
                  chosenProjects.length > 0
                    ? t('Services.addAnotherProject')
                    : t('Services.addProject')
                }
                options={projects.map((project) => ({
                  value: project.id,
                  label: project.name,
                  icon: <ProjectIcon look={project.look} size="small" />,
                  hint: isLinked(project) ? t('Services.alreadyLinked') : project.description,
                }))}
                values={chosenProjects.map(({ id }) => id)}
                error={errorOf('projects')}
                onChange={chooseProjects}
              />
            </div>
          </CardRow>
        </Card>
      </Block>
    </Detail>
  )
}
