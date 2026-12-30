import { DetailRow } from '@src/components/detail/DetailRow'
import { SeverityTag } from '@src/components/security/SeverityTag'
import type { StandaloneAction } from '@src/domain/attention'
import { PauseButton } from './PauseButton'
import { useActionDescription } from './useActionDescription'

export function ProjectActionRow({ action }: { action: StandaloneAction }) {
  const { icon, title, detail, link } = useActionDescription()(action)

  return (
    <DetailRow icon={icon} title={title} detail={detail} url={link?.url}>
      {action.kind === 'inactivity' && <PauseButton projectId={action.project.id} />}
      <SeverityTag severity={action.level} />
    </DetailRow>
  )
}
