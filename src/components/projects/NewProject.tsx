'use client'

import { addProject } from '@src/actions/projects'
import { Detail } from '@src/components/detail/Detail'
import { EditableHeader } from '@src/components/detail/EditableHeader'
import { FormButtons } from '@src/components/forms/FormButtons'
import { useFocusOnMount } from '@src/components/forms/useFocusOnMount'
import { useNavigateWhileMounted } from '@src/components/forms/useNavigateWhileMounted'
import { useNotify } from '@src/components/forms/useNotify'
import { useSubmission } from '@src/components/forms/useSubmission'
import { TextField } from '@src/components/ui/TextField'
import { Tile } from '@src/components/ui/Tile'
import { useDraft } from '@src/components/workspace/useDraft'
import { PATHS } from '@src/paths'
import { Folder, Globe } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId } from 'react'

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
        tile={
          <Tile size="large">
            <Folder />
          </Tile>
        }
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
