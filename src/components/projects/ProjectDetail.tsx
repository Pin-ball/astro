'use client'

import { editProject } from '@src/actions/projects'
import type { Project } from '@src/domain/project'
import type { KnownService } from '@src/domain/service'
import { PATHS } from '@src/paths'
import { ExternalLink, GitBranch, Pencil } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Detail } from '../detail/Detail'
import { DetailHeader } from '../detail/DetailHeader'
import { usePinnedAddress } from '../detail/usePinnedAddress'
import { RevertButton } from '../forms/RevertButton'
import { useFocusOnClose } from '../forms/useFocusOnClose'
import { ProjectIcon } from '../icons/ProjectIcon'
import { LinkedServices } from '../links/LinkedServices'
import { Button } from '../ui/Button'
import { Tag } from '../ui/Tag'
import { ProjectEditor } from './ProjectEditor'
import { useProjectDraft } from './useProjectDraft'

type ProjectDetailProps = {
  readonly project: Project
  readonly services: readonly KnownService[]
}

export function ProjectDetail({ project, services }: ProjectDetailProps) {
  const t = useTranslations()
  const draft = useProjectDraft(project)
  const editRef = useFocusOnClose<HTMLButtonElement>(draft.isOpen)
  const pinAddress = usePinnedAddress(PATHS.projects.detail(project.id))

  function edit(): void {
    draft.open()
    pinAddress()
  }

  if (draft.isOpen) return <ProjectEditor project={project} services={services} />

  const { id, name, state, description, address, repositories } = project

  return (
    <Detail title={name} parent={{ href: PATHS.projects.list, label: t('Projects.title') }}>
      <DetailHeader
        tile={<ProjectIcon name={name} size="large" />}
        title={name}
        subtitle={
          <>
            {description.value}
            <RevertButton
              field={description}
              onRevert={(detected) => editProject({ id, description: detected })}
            />
          </>
        }
        actions={
          <>
            {address.value && (
              <Button href={`https://${address.value}`} target="_blank" rel="noreferrer">
                <ExternalLink />
                {t('Projects.visit')}
              </Button>
            )}
            <Button ref={editRef} onClick={edit}>
              <Pencil />
              {t('Actions.edit')}
            </Button>
          </>
        }
        facts={
          <>
            {state !== 'active' && <Tag>{t(`States.${state}`)}</Tag>}
            {address.value && (
              <span className="wrap-anywhere">
                {address.value}
                <RevertButton
                  field={address}
                  onRevert={(detected) => editProject({ id, address: detected })}
                />
              </span>
            )}
            {repositories.map(({ id: repositoryId, fullName, path }) => (
              <span key={`${repositoryId}/${path}`} className="inline-flex items-center gap-1.75">
                <GitBranch className="size-3.75" />
                {path ? `${fullName}/${path}` : fullName}
              </span>
            ))}
          </>
        }
      />
      <LinkedServices project={project} services={services} />
    </Detail>
  )
}
