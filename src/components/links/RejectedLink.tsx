import { rejectLink, restoreLink } from '@src/actions/links'
import type { ProjectLink } from '@src/domain/project'
import { useTranslations } from 'next-intl'
import { useNotify } from '../forms/useNotify'
import { useRequest } from '../forms/useRequest'
import { Button } from '../ui/Button'
import { LinkRow } from './LinkRow'

type RejectedLinkProps = {
  readonly link: ProjectLink
}

export function RejectedLink({ link }: RejectedLinkProps) {
  const t = useTranslations('Links')
  const notify = useNotify()
  const { send, isPending } = useRequest()

  function restore(): void {
    send(() => restoreLink(link.id), {
      onDone: () =>
        notify(t('restored', { service: link.service.name }), () => rejectLink(link.id)),
    })
  }

  return (
    <LinkRow
      link={link}
      actions={
        <Button variant="ghost" disabled={isPending} onClick={restore}>
          {t('restore')}
        </Button>
      }
    />
  )
}
