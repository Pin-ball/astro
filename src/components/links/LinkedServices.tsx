import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { useFocusOnClose } from '@src/components/forms/useFocusOnClose'
import { IconButton } from '@src/components/ui/IconButton'
import { activeLinks } from '@src/domain/link'
import type { Project } from '@src/domain/project'
import { isProjectSource } from '@src/domain/project'
import type { KnownService } from '@src/domain/service'
import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { ActiveLink } from './ActiveLink'
import { LinkRow } from './LinkRow'
import { NewLink } from './NewLink'
import { OpenQuestions } from './OpenQuestions'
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
            {shownLinks.map((link) =>
              isProjectSource(link) ? (
                <LinkRow key={link.id} link={link} />
              ) : (
                <ActiveLink key={link.id} link={link} />
              ),
            )}
          </Card>
        )}
        {shownLinks.length === 0 && openQuestions.length === 0 && !draft.isOpen && (
          <p className="text-muted-foreground">{t('empty')}</p>
        )}
      </Block>
      <SetAsideItems links={rejectedLinks} questions={dismissedQuestions} />
    </>
  )
}
