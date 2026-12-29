import { editLink } from '@src/actions/links'
import type { ProjectLink } from '@src/domain/project'
import { resourceName } from '@src/domain/project'
import { useTranslations } from 'next-intl'
import { RevertLink } from './RevertLink'

type LinkResourceProps = {
  readonly link: ProjectLink
  readonly onEdit?: (() => void) | undefined
}

export function LinkResource({ link, onEdit }: LinkResourceProps) {
  const t = useTranslations('Links')
  const name = resourceName(link)

  if (name === null && onEdit) {
    return (
      <button
        type="button"
        className="text-muted-foreground hover:text-foreground"
        onClick={onEdit}
      >
        {t('noResource')}
      </button>
    )
  }

  if (name === null) return <span className="text-muted-foreground">{t('noResource')}</span>

  return (
    <div className="flex flex-wrap items-center gap-x-3.5">
      <span className="wrap-anywhere">{name}</span>
      <RevertLink
        field={link.resource}
        onRevert={(detected) => editLink({ id: link.id, resource: detected })}
      />
    </div>
  )
}
