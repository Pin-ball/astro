'use client'

import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { CardRow } from '@src/components/detail/CardRow'
import { useFocusOnMount } from '@src/components/forms/useFocusOnMount'
import { RepositoryLabel } from '@src/components/repositories/RepositoryLabel'
import { useScanning } from '@src/components/scanning/ScanProvider'
import { useScanLabel } from '@src/components/scanning/useScanLabel'
import { useScanSummary } from '@src/components/scanning/useScanSummary'
import { Button } from '@src/components/ui/Button'
import type { TrackedRepository } from '@src/domain/repositoryOffer'
import { summarizeScan } from '@src/domain/scan'
import { PATHS } from '@src/paths'
import { useTranslations } from 'next-intl'
import type { Findings } from './ScanFigures'
import { ScanFigures } from './ScanFigures'
import { WelcomeScreen } from './WelcomeScreen'

type FirstScanProps = {
  readonly repositories: readonly TrackedRepository[]
  readonly findings: Findings | null
}

export function FirstScan({ repositories, findings }: FirstScanProps) {
  const t = useTranslations()
  const { scan, isRunning, start } = useScanning()
  const scanLabel = useScanLabel()
  const describeScan = useScanSummary()
  const titleRef = useFocusOnMount<HTMLHeadingElement>()
  const isFinished = scan !== undefined && scan.finishedAt !== null
  const { finished, read, failed, total } = summarizeScan(scan ?? { steps: [] })
  const hasRead = isFinished && read > 0
  const finishedTitle = hasRead ? t('Welcome.finished') : t('Welcome.unread')

  function describeState(): string {
    if (!isFinished) return t('Welcome.leave')

    return hasRead ? t('Welcome.found') : describeScan(scan)
  }

  return (
    <WelcomeScreen
      titleRef={titleRef}
      title={isFinished ? finishedTitle : t('Welcome.scanning')}
      subtitle={<p aria-live="polite">{describeState()}</p>}
      footer={
        <>
          {!hasRead && (
            <Button variant="primary" size="large" disabled={isRunning} onClick={start}>
              {scanLabel}
            </Button>
          )}
          <Button href={PATHS.projects.list} size="large" variant={hasRead ? 'primary' : 'ghost'}>
            {t('Welcome.openProjects')}
          </Button>
        </>
      }
    >
      {!isFinished && total > 0 && (
        <progress
          aria-label={t('Welcome.scanning')}
          value={finished}
          max={total}
          className="bg-accent [&::-webkit-progress-bar]:bg-accent [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary mt-6 block h-1.5 w-full appearance-none overflow-hidden rounded-full"
        />
      )}
      <div aria-live="polite">
        {hasRead && findings && <ScanFigures findings={findings} failedCount={failed} />}
      </div>
      <Block title={t('Welcome.repositories')} count={repositories.length}>
        <Card>
          {repositories.map((repository) => {
            const step = scan?.steps.find(({ repositoryId }) => repositoryId === repository.id)

            return (
              <CardRow key={repository.id}>
                <RepositoryLabel repository={repository} step={step} />
              </CardRow>
            )
          })}
        </Card>
      </Block>
    </WelcomeScreen>
  )
}
