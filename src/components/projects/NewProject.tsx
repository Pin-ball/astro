'use client'

import { addProject } from '@src/actions/projects'
import { PATHS } from '@src/paths'
import { Globe } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { Detail } from '../detail/Detail'
import { EditableHeader } from '../detail/EditableHeader'
import { FormButtons } from '../forms/FormButtons'
import { useFocusOnMount } from '../forms/useFocusOnMount'
import { useNavigateWhileMounted } from '../forms/useNavigateWhileMounted'
import { useNotify } from '../forms/useNotify'
import { useSubmission } from '../forms/useSubmission'
import { ProjectIcon } from '../icons/ProjectIcon'
import { TextField } from '../ui/TextField'
import { useDraft } from '../workspace/useDraft'

const EMPTY_PROJECT = { name: '', description: '', address: '' }

export function NewProject() {
  const t = useTranslations('Projects')
  const navigate = useNavigateWhileMounted()
  const notify = useNotify()
  const formId = useId()
  const nameRef = useFocusOnMount<HTMLInputElement>()
  const { values, change, discard } = useDraft('projects/new', EMPTY_PROJECT)
  const { submit, isPending, errorOf } = useSubmission()

  function save(): void {
    submit(
      () => addProject(values),
      (projectId) => {
        discard()
        navigate(PATHS.projects.detail(projectId))
        notify(t('created'))
      },
    )
  }

  return (
    <Detail
      title={t('add')}
      parent={{ href: PATHS.projects.list, label: t('title') }}
      footer={
        <FormButtons
          formId={formId}
          label={t('create')}
          isPending={isPending}
          onCancel={() => {
            discard()
            navigate(PATHS.projects.list)
          }}
        />
      }
    >
      <EditableHeader
        formId={formId}
        title={t('add')}
        tile={<ProjectIcon name={values.name} size="large" />}
        facts={
          <TextField
            label={t('address')}
            placeholder={t('optionalAddress')}
            value={values.address}
            error={errorOf('address')}
            icon={<Globe />}
            className="w-55 @max-[600px]:flex-1"
            onChange={(address) => change({ address })}
          />
        }
        onSubmit={save}
      >
        <TextField
          label={t('name')}
          value={values.name}
          error={errorOf('name')}
          isTitle
          inputRef={nameRef}
          onChange={(name) => change({ name })}
        />
        <TextField
          label={t('description')}
          placeholder={t('optionalDescription')}
          value={values.description}
          error={errorOf('description')}
          onChange={(description) => change({ description })}
        />
      </EditableHeader>
    </Detail>
  )
}
