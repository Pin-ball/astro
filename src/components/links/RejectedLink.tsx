import { rejectLink, restoreLink } from '@src/actions/links'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { Button } from '@src/components/ui/Button'
import type { ProjectLink } from '@src/domain/project'
import { isProjectSource } from '@src/domain/project'
import { useTranslations } from 'next-intl'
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
        notify(
          t('restored', { service: link.service.name }),
          isProjectSource(link) ? undefined : () => rejectLink(link.id),
        ),
    })
  }

  return (
    <LinkRow
      link={link}
      actions={
        <Button disabled={isPending} onClick={restore}>
          {t('restore')}
        </Button>
      }
    />
  )
}
