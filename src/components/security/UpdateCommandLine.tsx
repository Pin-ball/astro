import { useNotify } from '@src/components/forms/useNotify'
import { IconButton } from '@src/components/ui/IconButton'
import type { UpdateCommand } from '@src/domain/dependencies/updateCommands'
import { Copy } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId } from 'react'

export function UpdateCommandLine({ command }: { command: UpdateCommand }) {
  const t = useTranslations('Security')
  const notify = useNotify()
  const textId = useId()
  const { text, canBeMajor } = command

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text)
      notify(t('copied'))
    } catch {
      notify(t('copyFailed'))
    }
  }

  return (
    <div>
      <div className="bg-background flex items-start gap-2 rounded-lg border py-1 pr-1 pl-3">
        <code id={textId} className="min-w-0 flex-1 py-1.25 text-[12.5px] leading-5 wrap-anywhere">
          {text}
        </code>
        <IconButton label={t('copy')} aria-describedby={textId} onClick={copy}>
          <Copy />
        </IconButton>
      </div>
      {canBeMajor && <p className="text-muted-foreground mt-1">{t('majorUpdate')}</p>}
    </div>
  )
}
