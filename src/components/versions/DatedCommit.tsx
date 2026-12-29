import { ExternalLink } from '@src/components/ui/ExternalLink'
import { useAge } from '@src/components/ui/useAge'

type DatedCommitProps = {
  readonly commit: string
  readonly url: string
  readonly createdAt: Date
}

const SHORT_LENGTH = 7

export function DatedCommit({ commit, url, createdAt }: DatedCommitProps) {
  const ageOf = useAge('long')

  return (
    <span className="text-muted-foreground flex items-baseline gap-3 text-[13px] whitespace-nowrap">
      <ExternalLink href={url}>
        <code className="text-[12.5px]">{commit.slice(0, SHORT_LENGTH)}</code>
      </ExternalLink>
      {ageOf(createdAt)}
    </span>
  )
}
