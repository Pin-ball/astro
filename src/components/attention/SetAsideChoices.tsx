import { Button } from '@src/components/ui/Button'
import { Calendar } from '@src/components/ui/Calendar'
import type { DecisionOutcome } from '@src/domain/actionDecision'
import { IGNORE_REASONS } from '@src/domain/actionDecision'
import { addDays, addMonth, dayOf } from '@src/lib/calendar'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

type SetAsideChoicesProps = {
  readonly isPending: boolean
  readonly onChoose: (outcome: DecisionOutcome) => void
}

export function SetAsideChoices({ isPending, onChoose }: SetAsideChoicesProps) {
  const t = useTranslations('SetAside')
  const [today] = useState(() => dayOf(new Date()))
  const tomorrow = addDays(today, 1)
  const shortcuts = [
    { label: t('tomorrow'), day: tomorrow },
    { label: t('nextWeek'), day: addDays(today, 7) },
    { label: t('nextMonth'), day: addMonth(today) },
  ]

  function postpone(until: Date): void {
    onChoose({ until, reason: null, handledAt: null })
  }

  return (
    <div className="grid gap-4 text-[13px]">
      <section aria-label={t('showAgain')} className="grid gap-2">
        <h3 className="text-muted-foreground">{t('showAgain')}</h3>
        <div className="flex flex-wrap gap-1.5">
          {shortcuts.map(({ label, day }) => (
            <Button key={label} disabled={isPending} onClick={() => postpone(day)}>
              {label}
            </Button>
          ))}
        </div>
        <Calendar firstDay={tomorrow} isDisabled={isPending} onChoose={postpone} />
      </section>
      <section aria-label={t('ignore')} className="grid gap-2">
        <h3 className="text-muted-foreground">{t('ignore')}</h3>
        <div className="flex flex-wrap gap-1.5">
          {IGNORE_REASONS.map((reason) => (
            <Button
              key={reason}
              disabled={isPending}
              onClick={() => onChoose({ until: null, reason, handledAt: null })}
            >
              {t(`reasons.${reason}`)}
            </Button>
          ))}
        </div>
      </section>
      <p className="text-muted-foreground text-xs">{t('comesBack')}</p>
    </div>
  )
}
