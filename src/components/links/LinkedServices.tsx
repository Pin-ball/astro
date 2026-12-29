import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { useFocusOnClose } from '@src/components/forms/useFocusOnClose'
import { Button } from '@src/components/ui/Button'
import { activeLinks } from '@src/domain/link'
import type { Project } from '@src/domain/project'
import type { KnownService } from '@src/domain/service'
import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { ActiveLink } from './ActiveLink'
import { DismissedQuestions } from './DismissedQuestions'
import { NewLink } from './NewLink'
import { OpenQuestions } from './OpenQuestions'
import { RejectedLink } from './RejectedLink'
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
  const rejectedLinks = project.links.filter((link) => link.isRejected)

  return (
    <>
      <OpenQuestions questions={project.questions} services={services} />
      <Block
        title={t('title')}
        count={shownLinks.length}
        action={
          <Button ref={addRef} variant="ghost" onClick={draft.open}>
            <Plus />
            {t('add')}
          </Button>
        }
      >
        {draft.isOpen && <NewLink project={project} services={services} />}
        {shownLinks.length > 0 && (
          <Card>
            {shownLinks.map((link) => (
              <ActiveLink key={link.id} link={link} />
            ))}
          </Card>
        )}
        {shownLinks.length === 0 && !draft.isOpen && (
          <p className="text-muted-foreground">{t('empty')}</p>
        )}
      </Block>
      {rejectedLinks.length > 0 && (
        <Block title={t('rejectedLinks')} count={rejectedLinks.length}>
          <Card>
            {rejectedLinks.map((link) => (
              <RejectedLink key={link.id} link={link} />
            ))}
          </Card>
        </Block>
      )}
      <DismissedQuestions questions={project.questions} />
    </>
  )
}
