import { judgeActions } from '@src/domain/handledAction'
import type { RepositoryReading } from '@src/domain/repositoryReading'
import type { DatabaseSession } from './client'
import { saveDeployments, saveUnreleased } from './deployments'
import { saveDetectedLinks } from './detectedLinks'
import { saveHealth } from './health'
import { lockProjects, lockServices } from './lockTable'
import { readProjects } from './projects'
import { saveDescription } from './repositories'
import type { RunningStep } from './scans'
import { finishStep, isStillClaimed } from './scans'
import { saveSecurity } from './security'
import { forgetHandledActions, returnHandledActions } from './setAsides'

export async function saveReading(
  database: DatabaseSession,
  step: RunningStep,
  reading: RepositoryReading,
): Promise<void> {
  const repositoryId = step.repository.id

  await database.transaction(async (transaction) => {
    await lockProjects(transaction)
    await lockServices(transaction)
    if (!(await isStillClaimed(transaction, step))) return

    const repositories = transaction.orm.public.Repository.where({ id: repositoryId })
    const { analyzedCommit } = await repositories.firstOrThrow()
    const isKnown = analyzedCommit !== null
    const previousProjects = await readProjects(transaction)

    await saveDescription(transaction, repositoryId, reading)
    const hasOtherVersion = await saveDeployments(transaction, repositoryId, reading.environments)

    const isOnlineVersionCut = reading.environments.some(
      ({ isProduction, isTruncated, online }) => isProduction && isTruncated && online === null,
    )
    if (!isOnlineVersionCut) await saveUnreleased(transaction, repositoryId, reading.unreleased)

    await saveSecurity(transaction, repositoryId, reading)
    await saveHealth(transaction, repositoryId, reading)

    const attachments = await transaction.orm.public.ProjectRepository.where({ repositoryId }).all()
    let newLinks = 0
    let missingLinks = 0

    for (const { projectId } of attachments) {
      const changes = await saveDetectedLinks(transaction, { projectId, repositoryId }, reading)
      newLinks += changes.newLinks
      missingLinks += changes.missingLinks
    }

    await repositories.updateFirst({ analyzedCommit: reading.commit })

    const { resolvedIds, remainingIds } = judgeActions({
      repositoryId,
      reading,
      before: previousProjects,
      after: await readProjects(transaction),
      now: new Date(),
    })
    await forgetHandledActions(transaction, resolvedIds)
    await returnHandledActions(transaction, remainingIds, step.startedAt)

    await finishStep(transaction, step, {
      state: 'done',
      isPartial:
        reading.isCodePartial ||
        reading.audit.kind === 'unavailable' ||
        reading.supportEnds === null ||
        reading.pendingFixes === null ||
        reading.environments.some(({ isTruncated }) => isTruncated),
      newLinks,
      missingLinks,
      resolvedActions: resolvedIds.length,
      hasNewCode: isKnown && analyzedCommit !== reading.commit,
      hasNewVersion: isKnown && hasOtherVersion,
    })
  })
}
