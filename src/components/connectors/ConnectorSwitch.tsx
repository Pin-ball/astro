import { setConnectorDisabled } from '@src/actions/connectors'
import { useRequest } from '@src/components/forms/useRequest'
import { Button } from '@src/components/ui/Button'
import { useTranslations } from 'next-intl'

type ConnectorSwitchProps = {
  readonly platform: string
  readonly name: string
  readonly isDisabled: boolean
}

export function ConnectorSwitch({ platform, name, isDisabled }: ConnectorSwitchProps) {
  const t = useTranslations('Connectors')
  const { isPending, send } = useRequest()

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Button
        disabled={isPending}
        onClick={() => send(() => setConnectorDisabled({ platform, isDisabled: !isDisabled }))}
      >
        {t(isDisabled ? 'enable' : 'disable')}
      </Button>
      {!isDisabled && (
        <span className="text-muted-foreground min-w-0 text-[13px]">
          {t('disableHint', { platform: name })}
        </span>
      )}
    </div>
  )
}
