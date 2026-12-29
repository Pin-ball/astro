import { Button } from '@src/components/ui/Button'
import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'

type FormButtonsProps = {
  readonly formId: string
  readonly label: string
  readonly isPending: boolean
  readonly onCancel: () => void
}

export function FormButtons({ formId, label, isPending, onCancel }: FormButtonsProps) {
  const t = useTranslations('Actions')

  return (
    <>
      <Button type="submit" form={formId} variant="primary" disabled={isPending}>
        <Check />
        {label}
      </Button>
      <Button disabled={isPending} onClick={onCancel}>
        {t('cancel')}
      </Button>
    </>
  )
}
