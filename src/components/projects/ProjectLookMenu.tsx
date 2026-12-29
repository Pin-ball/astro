import { Popover } from '@base-ui/react/popover'
import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { editProject } from '@src/actions/projects'
import { useReportFailure } from '@src/components/forms/useReportFailure'
import { ProjectIcon } from '@src/components/icons/ProjectIcon'
import { ProjectKindIcon } from '@src/components/icons/ProjectKindIcon'
import { RevertLink } from '@src/components/links/RevertLink'
import { PopupPanel } from '@src/components/ui/PopupPanel'
import { TextTooltip } from '@src/components/ui/TextTooltip'
import { toastManager } from '@src/components/ui/toastManager'
import type { Project } from '@src/domain/project'
import { projectLook } from '@src/domain/project'
import type { ProjectColor, ProjectKind, ProjectLook } from '@src/domain/projectLook'
import { PROJECT_COLORS, PROJECT_KINDS } from '@src/domain/projectLook'
import { useTranslations } from 'next-intl'
import { useOptimistic, useTransition } from 'react'

type LookChanges = {
  readonly kind?: ProjectKind
  readonly color?: ProjectColor
}

export function ProjectLookMenu({ project }: { project: Pick<Project, 'id' | 'kind' | 'color'> }) {
  const t = useTranslations()
  const reportFailure = useReportFailure()
  const [, startTransition] = useTransition()
  const { id, kind } = project
  const [look, showChanges] = useOptimistic(
    projectLook(project),
    (shownLook: ProjectLook, changes: LookChanges): ProjectLook => ({ ...shownLook, ...changes }),
  )

  function change(changes: LookChanges): void {
    startTransition(async () => {
      showChanges(changes)
      try {
        const result = await editProject({ id, ...changes })
        if (result.status !== 'done') toastManager.add({ title: t(`Refusals.${result.refusal}`) })
      } catch (error) {
        reportFailure(error)
      }
    })
  }

  return (
    <Popover.Root>
      <TextTooltip label={t('Projects.changeLook')}>
        <Popover.Trigger
          aria-label={t('Projects.changeLook')}
          className="hover:ring-border data-popup-open:ring-ring rounded-[13px] hover:ring-2 data-popup-open:ring-2"
        >
          <ProjectIcon look={look} size="large" />
        </Popover.Trigger>
      </TextTooltip>
      <Popover.Portal>
        <Popover.Positioner align="start" sideOffset={8} className="z-40">
          <Popover.Popup
            aria-label={t('Projects.changeLook')}
            render={<PopupPanel className="grid gap-3 p-3" />}
          >
            <div className="grid gap-1.5">
              <span className="text-muted-foreground text-[13px]">{t('Projects.kind')}</span>
              <RadioGroup<ProjectKind | null>
                aria-label={t('Projects.kind')}
                value={look.kind}
                onValueChange={(nextKind) => nextKind && change({ kind: nextKind })}
                className="flex gap-1"
              >
                {PROJECT_KINDS.map((value) => (
                  <TextTooltip key={value} label={t(`Kinds.${value}`)}>
                    <Radio.Root
                      value={value}
                      aria-label={t(`Kinds.${value}`)}
                      className="text-muted-foreground hover:text-foreground data-checked:bg-accent data-checked:text-foreground grid size-8 cursor-pointer place-items-center rounded-lg [&_svg]:size-4.5"
                    >
                      <ProjectKindIcon kind={value} />
                    </Radio.Root>
                  </TextTooltip>
                ))}
              </RadioGroup>
              <RevertLink
                field={kind}
                labelOf={(value) => t(`Kinds.${value}`)}
                onRevert={(detected) => editProject({ id, kind: detected })}
              />
            </div>
            <div className="grid gap-1.5">
              <span className="text-muted-foreground text-[13px]">{t('Projects.color')}</span>
              <RadioGroup
                aria-label={t('Projects.color')}
                value={look.color}
                onValueChange={(nextColor) => change({ color: nextColor })}
                className="flex gap-1"
              >
                {PROJECT_COLORS.map((value) => (
                  <TextTooltip key={value} label={t(`Colors.${value}`)}>
                    <Radio.Root
                      value={value}
                      aria-label={t(`Colors.${value}`)}
                      style={{ color: `var(--project-${value})` }}
                      className="group grid size-8 cursor-pointer place-items-center rounded-full"
                    >
                      <span className="group-data-checked:ring-foreground ring-offset-popover size-5 rounded-full bg-current ring-offset-2 group-data-checked:ring-2" />
                    </Radio.Root>
                  </TextTooltip>
                ))}
              </RadioGroup>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
