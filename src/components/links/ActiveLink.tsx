import { rejectLink, restoreLink } from '@src/actions/links'
import { useFocusOnClose } from '@src/components/forms/useFocusOnClose'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { IconButton } from '@src/components/ui/IconButton'
import type { ProjectLink } from '@src/domain/project'
import { Pencil, Unlink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import type { LinkField } from './LinkEditor'
import { LinkEditor } from './LinkEditor'
import { LinkRow } from './LinkRow'
import { useLinkDraft } from './useLinkDraft'

type ActiveLinkProps = {
  readonly link: ProjectLink
  readonly isOpenByDefault?: boolean
}

export function ActiveLink({ link, isOpenByDefault = false }: ActiveLinkProps) {
  const t = useTranslations('Links')
  const notify = useNotify()
  const draft = useLinkDraft(link)
  const [editedField, setEditedField] = useState<LinkField | null>(draft.isOpen ? 'usage' : null)
  const editRef = useFocusOnClose<HTMLButtonElement>(draft.isOpen)
  const { send, isPending } = useRequest()

  if (draft.isOpen) return <LinkEditor link={link} focusedField={editedField ?? 'usage'} />

  function edit(field: LinkField): void {
    setEditedField(field)
    draft.open()
  }

  function reject(): void {
    send(() => rejectLink(link.id), {
      onDone: () =>
        notify(t('rejected', { service: link.service.name }), () => restoreLink(link.id)),
    })
  }

  return (
    <LinkRow
      link={link}
      isOpenByDefault={isOpenByDefault || editedField !== null}
      onEditResource={() => edit('resource')}
      actions={
        <>
          <IconButton
            ref={editRef}
            label={t('edit', { service: link.service.name })}
            onClick={() => edit('usage')}
          >
            <Pencil />
          </IconButton>
          <IconButton
            label={t('reject', { service: link.service.name })}
            disabled={isPending}
            onClick={reject}
          >
            <Unlink />
          </IconButton>
        </>
      }
    />
  )
}
