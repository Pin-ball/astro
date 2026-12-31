import { ExternalLink } from '@src/components/ui/ExternalLink'
import type { PackageAlert } from '@src/domain/security'
import { shortenTitle } from '@src/domain/vulnerability'
import { useTranslations } from 'next-intl'
import { SeverityDot } from './SeverityDot'

export function AdvisoryList({ alert }: { alert: PackageAlert }) {
  const t = useTranslations('Security')
  const { name, dependencyPath, advisories } = alert
  const intermediates = dependencyPath.slice(1, -1)

  return (
    <div className="grid gap-2 text-[13px] leading-5">
      {intermediates.length > 0 && (
        <p className="text-muted-foreground wrap-anywhere">
          {t('via', { path: intermediates.join(' → ') })}
        </p>
      )}
      <ul className="grid gap-2">
        {advisories.map(({ id, cve, title, severity, url, fixedVersion }) => (
          <li key={id} className="flex gap-2.5">
            <SeverityDot severity={severity} />
            <span className="min-w-0">
              <ExternalLink href={url}>{shortenTitle(title, name)}</ExternalLink>
              <span className="text-muted-foreground block">
                {cve ?? id} ·{' '}
                {fixedVersion === null ? (
                  <span className="text-warning">{t('withoutFix')}</span>
                ) : (
                  t('fixedIn', { version: fixedVersion })
                )}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
