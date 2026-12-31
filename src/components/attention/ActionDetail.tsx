'use client'

import { Detail } from '@src/components/detail/Detail'
import { DetailHeader } from '@src/components/detail/DetailHeader'
import { ProjectIcon } from '@src/components/icons/ProjectIcon'
import { Button } from '@src/components/ui/Button'
import { TextTooltip } from '@src/components/ui/TextTooltip'
import { Tile } from '@src/components/ui/Tile'
import type { ActionDecision } from '@src/domain/actionDecision'
import type { RequiredAction } from '@src/domain/attention'
import { projectsOf } from '@src/domain/attention'
import { canBeHandled } from '@src/domain/handledAction'
import type { Project } from '@src/domain/project'
import type { KnownService } from '@src/domain/service'
import { PATHS } from '@src/paths'
import { ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { ActionContent } from './ActionContent'
import { DependencyFacts } from './DependencyFacts'
import { HandledButton } from './HandledButton'
import { PauseButton } from './PauseButton'
import { RestoreButton } from './RestoreButton'
import { SetAsideMenu } from './SetAsideMenu'
import { useActionDescription } from './useActionDescription'
import { useDecisionDescription } from './useDecisionDescription'
import { VerifyButton } from './VerifyButton'

type ActionDetailProps = {
  readonly action: RequiredAction
  readonly decision: ActionDecision | undefined
  readonly isFoundAgain: boolean
  readonly project: Project | undefined
  readonly scannableProjects: readonly Pick<Project, 'id' | 'name'>[]
  readonly services: readonly KnownService[]
}

export function ActionDetail({
  action,
  decision,
  isFoundAgain,
  project,
  scannableProjects,
  services,
}: ActionDetailProps) {
  const t = useTranslations('ToDo')
  const tSetAside = useTranslations('SetAside')
  const level = useTranslations('Severities')(action.level)
  const { icon, title, detail, link } = useActionDescription()(action)
  const describeDecision = useDecisionDescription()
  const projects = projectsOf(action)

  return (
    <Detail
      title={title}
      parent={{ href: PATHS.toDo.list, label: t('title') }}
      footer={
        <>
          {link && (
            <Button
              href={link.url}
              variant="primary"
              target="_blank"
              rel="noreferrer"
              data-shortcut="o"
            >
              <ExternalLink />
              {link.label}
            </Button>
          )}
          {action.kind === 'inactivity' && <PauseButton projectId={action.project.id} />}
          <span className="ml-auto flex flex-wrap justify-end gap-2">
            {decision ? (
              <>
                <RestoreButton decision={decision} />
                {decision.handledAt && <VerifyButton projects={scannableProjects} />}
              </>
            ) : (
              <>
                {canBeHandled(action) && <HandledButton action={action} />}
                <SetAsideMenu action={action} />
              </>
            )}
          </span>
        </>
      }
    >
      <DetailHeader
        tile={
          <TextTooltip label={level}>
            <span>
              <Tile size="large" color={`var(--${action.level})`}>
                {icon}
              </Tile>
              <span className="sr-only">{level}</span>
            </span>
          </TextTooltip>
        }
        title={title}
        subtitle={
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            {projects.map(({ id, name, look }) => (
              <Link
                key={id}
                href={PATHS.projects.detail(id)}
                className="text-foreground decoration-ring flex items-center gap-2 font-medium underline-offset-3 hover:underline"
              >
                <ProjectIcon look={look} size="small" />
                {name}
              </Link>
            ))}
            {projects.length === 0 && detail}
          </div>
        }
        facts={
          <>
            {action.kind === 'dependencyUpdate' && (
              <span className="flex items-center gap-3.5">
                <DependencyFacts action={action} />
              </span>
            )}
            {projects.length > 0 && detail}
            {isFoundAgain && <span className="text-foreground">{tSetAside('foundAgain')}</span>}
            {decision && <span className="text-foreground">{describeDecision(decision)}</span>}
          </>
        }
      />
      <ActionContent action={action} project={project} services={services} />
    </Detail>
  )
}
