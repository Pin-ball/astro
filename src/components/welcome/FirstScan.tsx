'use client'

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
import { WelcomeScreen } from './WelcomeScreen'

type FirstScanProps = {
  readonly repositories: readonly TrackedRepository[]
  readonly questionCount: number
}

export function FirstScan({ repositories, questionCount }: FirstScanProps) {
  const t = useTranslations()
  const { scan, isRunning, start } = useScanning()
  const scanLabel = useScanLabel()
  const describeScan = useScanSummary()
  const titleRef = useFocusOnMount<HTMLHeadingElement>()
  const isFinished = scan !== undefined && scan.finishedAt !== null
  const { finished, read, total } = summarizeScan(scan ?? { steps: [] })
  const hasRead = isFinished && read > 0
  const finishedTitle = hasRead ? t('Welcome.finished') : t('Welcome.unread')

  return (
    <WelcomeScreen
      titleRef={titleRef}
      title={isFinished ? finishedTitle : t('Welcome.scanning')}
      subtitle={
        <div aria-live="polite">
          <p>{isFinished ? describeScan(scan) : t('Welcome.leave')}</p>
          {isFinished && questionCount > 0 && (
            <p>{t('Welcome.questions', { count: questionCount })}</p>
          )}
        </div>
      }
      footer={
        <>
          {!hasRead && (
            <Button variant="primary" disabled={isRunning} onClick={start}>
              {scanLabel}
            </Button>
          )}
          <Button href={PATHS.projects.list} variant={hasRead ? 'primary' : 'ghost'}>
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
      <div className="mt-6">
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
      </div>
    </WelcomeScreen>
  )
}
