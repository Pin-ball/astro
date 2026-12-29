import { rejectLink, restoreLink } from '@src/actions/links'
import { useFocusOnClose } from '@src/components/forms/useFocusOnClose'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { Button } from '@src/components/ui/Button'
import { IconButton } from '@src/components/ui/IconButton'
import type { ProjectLink } from '@src/domain/project'
import { Pencil, Unlink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { LinkEditor } from './LinkEditor'
import { LinkRow } from './LinkRow'
import { useLinkDraft } from './useLinkDraft'

type ActiveLinkProps = {
  readonly link: ProjectLink
}

export function ActiveLink({ link }: ActiveLinkProps) {
  const t = useTranslations('Links')
  const notify = useNotify()
  const draft = useLinkDraft(link)
  const editRef = useFocusOnClose<HTMLButtonElement>(draft.isOpen)
  const { send, isPending } = useRequest()

  if (draft.isOpen) return <LinkEditor link={link} />

  function reject(): void {
    send(() => rejectLink(link.id), {
      onDone: () =>
        notify(t('rejected', { service: link.service.name }), () => restoreLink(link.id)),
    })
  }

  return (
    <LinkRow
      link={link}
      actions={
        <div className="flex shrink-0 items-center gap-1">
          {link.usage.value === null && (
            <Button variant="ghost" onClick={draft.open}>
              {t('specifyUsage')}
            </Button>
          )}
          <IconButton
            ref={editRef}
            label={t('edit', { service: link.service.name })}
            onClick={draft.open}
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
        </div>
      }
    />
  )
}
