import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { StatusRow } from '@src/components/detail/StatusRow'
import { useFocusOnClose } from '@src/components/forms/useFocusOnClose'
import { IconButton } from '@src/components/ui/IconButton'
import type { Project } from '@src/domain/project'
import { activeLinks } from '@src/domain/projectService'
import type { KnownService } from '@src/domain/service'
import { Layers, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { NewLink } from './NewLink'
import { OpenQuestions } from './OpenQuestions'
import { ServiceLinkRow } from './ServiceLinkRow'
import { SetAsideItems } from './SetAsideItems'
import { useNewLinkDraft } from './useNewLinkDraft'

type LinkedServicesProps = {
  readonly project: Project
  readonly services: readonly KnownService[]
}

export function LinkedServices({ project, services }: LinkedServicesProps) {
  const t = useTranslations('Links')
  const draft = useNewLinkDraft(`projects/${project.id}`)
  const addRef = useFocusOnClose<HTMLButtonElement>(draft.isOpen)
  const shownLinks = activeLinks(project.links)
  const openQuestions = project.questions.filter(({ isDismissed }) => !isDismissed)
  const dismissedQuestions = project.questions.filter(({ isDismissed }) => isDismissed)
  const rejectedLinks = project.links.filter((link) => link.isRejected)

  return (
    <>
      <Block
        title={t('title')}
        count={shownLinks.length}
        action={
          <IconButton ref={addRef} label={t('add')} onClick={draft.open}>
            <Plus />
          </IconButton>
        }
      >
        {draft.isOpen && <NewLink project={project} services={services} />}
        {(shownLinks.length > 0 || openQuestions.length > 0) && (
          <Card>
            {openQuestions.length > 0 && (
              <OpenQuestions questions={openQuestions} links={shownLinks} services={services} />
            )}
            {shownLinks.map((link) => (
              <ServiceLinkRow key={link.id} link={link} />
            ))}
          </Card>
        )}
        {shownLinks.length === 0 && openQuestions.length === 0 && !draft.isOpen && (
          <Card>
            <StatusRow icon={<Layers />}>{t('empty')}</StatusRow>
          </Card>
        )}
      </Block>
      <SetAsideItems links={rejectedLinks} questions={dismissedQuestions} />
    </>
  )
}
