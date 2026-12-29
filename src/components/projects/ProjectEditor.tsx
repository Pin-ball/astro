import { editProject } from '@src/actions/projects'
import { Detail } from '@src/components/detail/Detail'
import { EditableHeader } from '@src/components/detail/EditableHeader'
import { FormButtons } from '@src/components/forms/FormButtons'
import { useFocusOnMount } from '@src/components/forms/useFocusOnMount'
import { useNotify } from '@src/components/forms/useNotify'
import { useSubmission } from '@src/components/forms/useSubmission'
import { ProjectIcon } from '@src/components/icons/ProjectIcon'
import { LinkedServices } from '@src/components/links/LinkedServices'
import { SelectField } from '@src/components/ui/SelectField'
import { TextField } from '@src/components/ui/TextField'
import { TextTooltip } from '@src/components/ui/TextTooltip'
import { changedValues } from '@src/components/workspace/changedValues'
import type { Project } from '@src/domain/project'
import { projectLook } from '@src/domain/project'
import { PROJECT_STATES } from '@src/domain/projectState'
import type { KnownService } from '@src/domain/service'
import { PATHS } from '@src/paths'
import { Archive, CircleCheck, CirclePause, Globe } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { useProjectDraft } from './useProjectDraft'

type ProjectEditorProps = {
  readonly project: Project
  readonly services: readonly KnownService[]
}

const STATE_ICONS = {
  active: <CircleCheck />,
  paused: <CirclePause />,
  archived: <Archive />,
}

export function ProjectEditor({ project, services }: ProjectEditorProps) {
  const t = useTranslations()
  const notify = useNotify()
  const formId = useId()
  const firstFieldRef = useFocusOnMount<HTMLInputElement>()
  const { initialValues, values, change, discard } = useProjectDraft(project)
  const { submit, isPending, errorOf } = useSubmission()
  const isNameLocked = project.repositories.length > 0

  function save(): void {
    const submittedValues = isNameLocked ? { ...values, name: project.name } : values
    const changes = changedValues(initialValues, submittedValues)
    const previousValues = changedValues(submittedValues, initialValues)

    submit(
      () => editProject({ id: project.id, ...changes }),
      () => {
        discard()
        notify(t(changes.state === 'archived' ? 'Projects.archived' : 'Projects.saved'), () =>
          editProject({ id: project.id, ...previousValues }),
        )
      },
    )
  }

  return (
    <Detail
      title={t('Actions.editTitle', { name: project.name })}
      parent={{ href: PATHS.projects.list, label: t('Projects.title') }}
      footer={
        <FormButtons
          formId={formId}
          label={t('Actions.save')}
          isPending={isPending}
          onCancel={discard}
        />
      }
    >
      <EditableHeader
        formId={formId}
        title={t('Actions.editTitle', { name: project.name })}
        tile={<ProjectIcon look={projectLook(project)} size="large" />}
        facts={
          <>
            <SelectField
              label={t('Projects.state')}
              options={PROJECT_STATES.map((state) => ({
                value: state,
                label: t(`States.${state}`),
                icon: STATE_ICONS[state],
                hint: t(`Projects.stateHints.${state}`),
              }))}
              value={values.state}
              onChange={(state) => change({ state })}
            />
            <TextField
              label={t('Projects.address')}
              value={values.address}
              error={errorOf('address')}
              icon={<Globe />}
              className="w-55 @max-[600px]:flex-1"
              onChange={(address) => change({ address })}
            />
          </>
        }
        onSubmit={save}
      >
        {isNameLocked ? (
          <TextTooltip label={t('Projects.nameLocked')}>
            <button
              type="button"
              className="w-fit cursor-default px-2 py-1.25 text-2xl leading-7.5 font-semibold tracking-tight"
            >
              {project.name}
              <span className="sr-only">, {t('Projects.nameLocked')}</span>
            </button>
          </TextTooltip>
        ) : (
          <TextField
            label={t('Projects.name')}
            value={values.name}
            error={errorOf('name')}
            isTitle
            inputRef={firstFieldRef}
            onChange={(name) => change({ name })}
          />
        )}
        <TextField
          label={t('Projects.description')}
          value={values.description}
          error={errorOf('description')}
          inputRef={isNameLocked ? firstFieldRef : undefined}
          onChange={(description) => change({ description })}
        />
      </EditableHeader>
      <LinkedServices project={project} services={services} />
    </Detail>
  )
}
