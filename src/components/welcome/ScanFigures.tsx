import { cn } from '@src/lib/cn'
import { useTranslations } from 'next-intl'

export type Findings = {
  readonly projects: number
  readonly services: number
  readonly questions: number
}

type ScanFiguresProps = {
  readonly findings: Findings
  readonly failedCount: number
}

export function ScanFigures({ findings, failedCount }: ScanFiguresProps) {
  const t = useTranslations('Welcome.figures')
  const { projects, services, questions } = findings
  const figures = [
    { key: 'projects', count: projects, isWarning: false },
    { key: 'services', count: services, isWarning: false },
    { key: 'questions', count: questions, isWarning: false },
    { key: 'failures', count: failedCount, isWarning: true },
  ] as const
  const shownFigures = figures.filter(
    ({ key, count }) => count > 0 || key === 'projects' || key === 'services',
  )

  return (
    <ul className="bg-card divide-divider max-tablet:divide-y tablet:auto-cols-fr tablet:grid-flow-col tablet:divide-x mt-6 grid rounded-xl border">
      {shownFigures.map(({ key, count, isWarning }) => (
        <li
          key={key}
          className={cn(
            'tablet:flex-col tablet:items-start tablet:gap-0.5 tablet:py-4 flex items-baseline gap-2.5 px-5 py-3',
            isWarning && 'text-warning',
          )}
        >
          <span className="text-2xl leading-8 font-semibold tracking-tight tabular-nums">
            {count}
          </span>
          <span className={cn('text-[13px]', !isWarning && 'text-muted-foreground')}>
            {t(key, { count })}
          </span>
        </li>
      ))}
    </ul>
  )
}
