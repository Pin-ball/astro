import { signOut } from '@src/access/actions'
import type { Owner } from '@src/access/createAccess'
import { Card } from '@src/components/detail/Card'
import { CardRow } from '@src/components/detail/CardRow'
import { Detail } from '@src/components/detail/Detail'
import { DetailHeader } from '@src/components/detail/DetailHeader'
import { Button } from '@src/components/ui/Button'
import { Tile } from '@src/components/ui/Tile'
import { PATHS } from '@src/paths'
import { CircleUser, LogOut } from 'lucide-react'
import { useFormatter, useNow, useTranslations } from 'next-intl'

export function AccountSettings({ name, login, signedInAt, expiresAt }: Owner) {
  const t = useTranslations('Settings')
  const format = useFormatter()
  const now = useNow()

  const facts = [
    { label: t('accountName'), value: name },
    {
      label: t('accountLogin'),
      value: login && (
        <a
          href={`https://github.com/${login}`}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-3"
        >
          {login}
        </a>
      ),
    },
    { label: t('signedIn'), value: format.relativeTime(signedInAt, now) },
    {
      label: t('sessionEnd'),
      value: t('sessionEndDetail', {
        end: format.relativeTime(expiresAt, { now, unit: 'day' }),
      }),
    },
  ]

  return (
    <Detail title={t('account')} parent={{ href: PATHS.settings.list, label: t('title') }}>
      <DetailHeader
        tile={
          <Tile size="large">
            <CircleUser />
          </Tile>
        }
        title={t('account')}
        subtitle={t('accountScope')}
        actions={
          <form action={signOut}>
            <Button type="submit">
              <LogOut />
              {t('signOut')}
            </Button>
          </form>
        }
      />
      <div className="mt-8">
        <Card>
          {facts.map(
            ({ label, value }) =>
              value && (
                <CardRow key={label}>
                  <span className="text-muted-foreground w-36 shrink-0">{label}</span>
                  <span className="min-w-0 wrap-anywhere">{value}</span>
                </CardRow>
              ),
          )}
        </Card>
      </div>
    </Detail>
  )
}
