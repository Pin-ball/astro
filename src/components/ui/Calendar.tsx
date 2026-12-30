import { addDays, firstOfMonth, listMonthDays, mondayIndex } from '@src/lib/calendar'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import { useState } from 'react'
import { IconButton } from './IconButton'

const A_MONDAY = new Date(Date.UTC(2024, 0, 1))
const WEEK = Array.from({ length: 7 }, (_, index) => addDays(A_MONDAY, index))

type CalendarProps = {
  readonly firstDay: Date
  readonly isDisabled: boolean
  readonly onChoose: (day: Date) => void
}

export function Calendar({ firstDay, isDisabled, onChoose }: CalendarProps) {
  const t = useTranslations('Calendar')
  const format = useFormatter()
  const [month, setMonth] = useState(firstOfMonth(firstDay))

  return (
    <div>
      <div className="mb-1 flex items-center">
        <span aria-live="polite" className="flex-1 pl-2 font-medium first-letter:uppercase">
          {format.dateTime(month, { month: 'long', year: 'numeric', timeZone: 'UTC' })}
        </span>
        <IconButton
          label={t('previousMonth')}
          disabled={month <= firstDay}
          className="disabled:opacity-40"
          onClick={() => setMonth(firstOfMonth(month, -1))}
        >
          <ChevronLeft />
        </IconButton>
        <IconButton label={t('nextMonth')} onClick={() => setMonth(firstOfMonth(month, 1))}>
          <ChevronRight />
        </IconButton>
      </div>
      <div className="grid grid-cols-7 text-center text-[13px] tabular-nums">
        {WEEK.map((day) => (
          <span
            key={day.getTime()}
            aria-hidden="true"
            className="text-muted-foreground grid h-7 place-items-center text-xs"
          >
            {format.dateTime(day, { weekday: 'narrow', timeZone: 'UTC' })}
          </span>
        ))}
        {listMonthDays(month).map((day) => (
          <button
            key={day.getTime()}
            type="button"
            disabled={isDisabled || day < firstDay}
            aria-label={format.dateTime(day, { dateStyle: 'full', timeZone: 'UTC' })}
            style={{ gridColumnStart: mondayIndex(day) + 1 }}
            className="enabled:hover:bg-accent disabled:text-muted-foreground h-8 rounded-md disabled:opacity-50"
            onClick={() => onChoose(day)}
          >
            {day.getUTCDate()}
          </button>
        ))}
      </div>
    </div>
  )
}
