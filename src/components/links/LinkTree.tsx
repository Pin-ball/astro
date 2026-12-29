import { UsageIcon } from '@src/components/icons/UsageIcon'
import type { ProjectLink } from '@src/domain/project'
import { Box, CircleQuestionMark, ScanSearch } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { LinkBranch } from './LinkBranch'
import { LinkBranches } from './LinkBranches'
import { LinkEvidence } from './LinkEvidence'
import { LinkResource } from './LinkResource'
import { LinkUsage } from './LinkUsage'

type LinkTreeProps = {
  readonly link: ProjectLink
  readonly onEditResource?: (() => void) | undefined
}

export function LinkTree({ link, onEditResource }: LinkTreeProps) {
  const t = useTranslations('Links')
  const usage = link.usage.value

  return (
    <LinkBranches>
      <LinkBranch
        icon={usage ? <UsageIcon usage={usage} /> : <CircleQuestionMark />}
        label={t('usage')}
        isIncomplete={usage === null}
      >
        <LinkUsage link={link} isEditable={onEditResource !== undefined} />
      </LinkBranch>
      <LinkBranch icon={<Box />} label={t('resourceBranch')}>
        <LinkResource link={link} onEdit={onEditResource} />
      </LinkBranch>
      <LinkBranch icon={<ScanSearch />} label={t('evidenceBranch')}>
        <LinkEvidence link={link} />
      </LinkBranch>
    </LinkBranches>
  )
}
