'use client'

import { editProject } from '@src/actions/projects'
import { ToDoBlock } from '@src/components/attention/ToDoBlock'
import { Detail } from '@src/components/detail/Detail'
import { DetailHeader } from '@src/components/detail/DetailHeader'
import { usePinnedAddress } from '@src/components/detail/usePinnedAddress'
import { RevertButton } from '@src/components/forms/RevertButton'
import { useFocusOnClose } from '@src/components/forms/useFocusOnClose'
import { LinkedServices } from '@src/components/links/LinkedServices'
import { SecurityBlock } from '@src/components/security/SecurityBlock'
import { IconButton } from '@src/components/ui/IconButton'
import { Tag } from '@src/components/ui/Tag'
import { DeliveryPath } from '@src/components/versions/DeliveryPath'
import type { Project } from '@src/domain/project'
import type { KnownService } from '@src/domain/service'
import { PATHS } from '@src/paths'
import { Pencil } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { ProjectEditor } from './ProjectEditor'
import { ProjectLookMenu } from './ProjectLookMenu'
import { useProjectDraft } from './useProjectDraft'

type ProjectDetailProps = {
  readonly project: Project
  readonly services: readonly KnownService[]
  readonly setAsideIds: readonly string[]
}

export function ProjectDetail({ project, services, setAsideIds }: ProjectDetailProps) {
  const t = useTranslations()
  const draft = useProjectDraft(project)
  const editRef = useFocusOnClose<HTMLButtonElement>(draft.isOpen)
  const pinAddress = usePinnedAddress(PATHS.projects.detail(project.id))

  function edit(): void {
    draft.open()
    pinAddress()
  }

  if (draft.isOpen) return <ProjectEditor project={project} services={services} />

  const { id, name, state, description } = project

  return (
    <Detail title={name} parent={{ href: PATHS.projects.list, label: t('Projects.title') }}>
      <DetailHeader
        tile={<ProjectLookMenu project={project} />}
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
          <IconButton ref={editRef} label={t('Actions.edit')} onClick={edit}>
            <Pencil />
          </IconButton>
        }
        facts={state !== 'active' && <Tag>{t(`States.${state}`)}</Tag>}
      />
      <DeliveryPath project={project} />
      <ToDoBlock project={project} setAsideIds={setAsideIds} />
      <SecurityBlock project={project} />
      <LinkedServices project={project} services={services} />
    </Detail>
  )
}
