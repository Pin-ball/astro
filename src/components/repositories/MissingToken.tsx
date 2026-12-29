import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { describePlatform } from '@src/domain/service'
import { useTranslations } from 'next-intl'
import { CODE_PLATFORMS } from './codePlatforms'
import { TokenHelp } from './TokenHelp'

export function MissingToken() {
  const t = useTranslations('Repositories')

  return (
    <section className="mt-7">
      <p role="alert" className="font-medium">
        {t('tokenMissing')}
      </p>
      <ul className="mt-3 grid gap-3">
        {CODE_PLATFORMS.map((platform) => {
          const service = describePlatform(platform)

          return (
            <li key={platform} className="bg-card grid gap-2 rounded-xl border p-4">
              <h2 className="flex items-center gap-2.5 font-medium">
                <ServiceIcon service={service} size="small" />
                {service.name}
              </h2>
              <TokenHelp platform={platform} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
