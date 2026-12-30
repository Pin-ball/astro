import { useSupportDescription } from '@src/components/security/useSupportDescription'
import type { RequiredAction } from '@src/domain/attention'
import { fileName } from '@src/domain/fileName'
import { describePlatform } from '@src/domain/service'
import { joinDetails } from '@src/lib/joinDetails'
import {
  CalendarClock,
  CirclePause,
  CircleQuestionMark,
  CircleX,
  Files,
  KeyRound,
  Rocket,
  ShieldAlert,
} from 'lucide-react'
import { useFormatter, useNow, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

type ActionDescription = {
  readonly icon: ReactNode
  readonly title: string
  readonly detail: string
  readonly link?: { readonly label: string; readonly url: string } | undefined
}

export function useActionDescription(): (action: RequiredAction) => ActionDescription {
  const t = useTranslations()
  const format = useFormatter()
  const now = useNow()
  const describeSupport = useSupportDescription()

  function formatDate(date: Date): string {
    return format.dateTime(date, { dateStyle: 'long' })
  }

  return (action) => {
    switch (action.kind) {
      case 'committedEnv':
        return {
          icon: <KeyRound />,
          title: t('ToDo.committedEnv', { file: action.file.path }),
          detail: t('ToDo.committedEnvHint'),
          link: { label: t('Links.openFile'), url: action.file.url },
        }
      case 'failedDeployment':
        return {
          icon: <CircleX />,
          title: t('ToDo.failedDeployment', { environment: action.environment.name }),
          detail: t('ToDo.failedSince', { date: formatDate(action.environment.latest.createdAt) }),
          link: { label: t('ToDo.openCommit'), url: action.environment.latest.commitUrl },
        }
      case 'dependencyUpdate': {
        const { name, occurrences } = action
        const isFixable = occurrences.some(({ commands }) => commands.length > 0)

        return {
          icon: <ShieldAlert />,
          title: t(isFixable ? 'ToDo.updateDependency' : 'ToDo.watchDependency', { name }),
          detail: '',
        }
      }
      case 'pendingFix':
        return {
          icon: <Rocket />,
          title: t('ToDo.pendingFix'),
          detail: [...new Set(action.packages.map(({ name }) => name))].join(', '),
          link: action.repository.unreleased
            ? { label: t('Versions.compare'), url: action.repository.unreleased.comparisonUrl }
            : undefined,
        }
      case 'runtimeUpdate': {
        const { name, detail } = describeSupport(action.supportEnd)

        return {
          icon: <CalendarClock />,
          title: t('ToDo.updateRuntime', { name }),
          detail,
          link: { label: t('ToDo.openSupport'), url: action.supportEnd.url },
        }
      }
      case 'failedWorkflow':
        return {
          icon: <CircleX />,
          title: t('ToDo.failedWorkflow', { workflow: action.workflow.name }),
          detail: t('ToDo.failedSince', { date: formatDate(action.workflow.failedAt) }),
          link: { label: t('ToDo.openRun'), url: action.workflow.url },
        }
      case 'competingLockfiles':
        return {
          icon: <Files />,
          title: t('ToDo.competingLockfiles'),
          detail: joinDetails([
            action.folder,
            action.files.map(({ path }) => fileName(path)).join(', '),
          ]),
        }
      case 'missingLink': {
        const { service, missingSince } = action.link

        return {
          icon: <CircleQuestionMark />,
          title: t('ToDo.missingLink', { service: service.name }),
          detail: missingSince ? t('ToDo.missingSince', { date: formatDate(missingSince) }) : '',
        }
      }
      case 'unknownUsage':
        return {
          icon: <CircleQuestionMark />,
          title: t('ToDo.unknownUsage', { service: action.link.service.name }),
          detail: t('Links.unknownUsage'),
        }
      case 'unknownVariable':
        return {
          icon: <CircleQuestionMark />,
          title: t('ToDo.unknownVariable', { variable: action.question.signal }),
          detail: action.question.file ?? '',
        }
      case 'inactivity':
        return {
          icon: <CirclePause />,
          title: t('ToDo.inactivity'),
          detail: t('ToDo.inactiveSince', { date: formatDate(action.pushedAt) }),
        }
      case 'tokenExpiry':
        return {
          icon: <KeyRound />,
          title: t('ToDo.tokenExpiry', { platform: describePlatform(action.platform).name }),
          detail: t(action.expiresAt > now ? 'ToDo.tokenExpires' : 'ToDo.tokenExpired', {
            date: formatDate(action.expiresAt),
          }),
        }
    }
  }
}
