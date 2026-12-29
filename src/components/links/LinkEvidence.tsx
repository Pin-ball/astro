import type { ProjectLink } from '@src/domain/project'
import { groupEvidence } from '@src/domain/project'
import { useFormatter, useTranslations } from 'next-intl'
import { DetachVariable } from './DetachVariable'
import { EvidenceLink } from './EvidenceLink'
import { EvidenceRow } from './EvidenceRow'

export function LinkEvidence({ link }: { link: ProjectLink }) {
  const t = useTranslations('Links')
  const format = useFormatter()
  const { evidence, isManual, isRejected, missingSince } = link

  return (
    <div className="grid gap-1 text-[13px] leading-6">
      {isManual && (
        <p className="text-muted-foreground">
          {t(evidence.length === 0 ? 'noEvidence' : 'manual')}
        </p>
      )}
      {missingSince && (
        <p className="text-warning">
          {t('missingSince', {
            date: format.dateTime(missingSince, { day: 'numeric', month: 'long' }),
          })}
        </p>
      )}
      {groupEvidence(evidence).map(({ key, kind, file, items }) => (
        <EvidenceRow
          key={key}
          source={kind === 'deployment' || kind === 'repository' ? t(`evidence.${kind}`) : file}
        >
          {items.map((item) => (
            <span key={item.id} className="inline-flex items-center gap-1">
              <EvidenceLink evidence={item} />
              {item.questionId !== null && !isRejected && (
                <DetachVariable questionId={item.questionId} variable={item.signal} />
              )}
            </span>
          ))}
        </EvidenceRow>
      ))}
    </div>
  )
}
