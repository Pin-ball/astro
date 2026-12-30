import type { ProjectLink } from '@src/domain/project'
import { isProjectSource } from '@src/domain/project'
import { ActiveLink } from './ActiveLink'
import { LinkRow } from './LinkRow'

type ServiceLinkRowProps = {
  readonly link: ProjectLink
  readonly isOpenByDefault?: boolean
}

export function ServiceLinkRow(props: ServiceLinkRowProps) {
  return isProjectSource(props.link) ? <LinkRow {...props} /> : <ActiveLink {...props} />
}
