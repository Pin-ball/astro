import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { useReportFailure } from '@src/components/forms/useReportFailure'
import type { ReactNode } from 'react'
import { useOptimistic, useTransition } from 'react'

type ChoiceCardsProps<Value extends string> = {
  readonly label: string
  readonly choices: readonly {
    readonly value: Value
    readonly label: string
    readonly preview?: ReactNode
  }[]
  readonly value: Value
  readonly onChoose: (value: Value) => Promise<void>
}

export function ChoiceCards<Value extends string>({
  label,
  choices,
  value,
  onChoose,
}: ChoiceCardsProps<Value>) {
  const reportFailure = useReportFailure()
  const [, startTransition] = useTransition()
  const [shownValue, setShownValue] = useOptimistic(value)

  function choose(nextValue: Value): void {
    startTransition(async () => {
      setShownValue(nextValue)
      try {
        await onChoose(nextValue)
      } catch (error) {
        reportFailure(error)
      }
    })
  }

  return (
    <RadioGroup
      aria-label={label}
      value={shownValue}
      onValueChange={choose}
      className="grid max-w-160 grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3"
    >
      {choices.map((choice) => (
        <Radio.Root
          key={choice.value}
          value={choice.value}
          className="bg-card not-data-checked:hover:border-ring data-checked:border-foreground grid cursor-pointer gap-2.5 rounded-xl border p-2.5 text-center font-medium"
        >
          {choice.preview}
          {choice.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  )
}
