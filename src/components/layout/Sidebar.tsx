'use client'

import { Tag } from '@src/components/ui/Tag'
import { PATHS } from '@src/paths'
import { Folder, Inbox, Layers, Network, Settings } from 'lucide-react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Logo } from './Logo'
import { SidebarItem } from './SidebarItem'

type SidebarProps = {
  readonly criticalCount: number
  readonly searchButton: ReactNode
  readonly scanButton: ReactNode
}

export function Sidebar({ criticalCount, searchButton, scanButton }: SidebarProps) {
  const t = useTranslations('Sidebar')

  return (
    <aside className="max-tablet:flex-row max-tablet:px-2 max-tablet:py-1.5 flex min-w-0 flex-col gap-0.5 overflow-hidden px-2.5 py-3.5">
      <Link
        href={PATHS.home}
        className="max-tablet:w-9 flex h-9 items-center gap-2.5 overflow-hidden rounded-lg px-1.75 text-[15px] font-semibold"
      >
        <Logo />
        <span>Astro</span>
      </Link>
      <div className="max-tablet:mt-0 mt-3.5">{searchButton}</div>
      <nav
        aria-label={t('label')}
        className="max-tablet:mt-0 max-tablet:flex-row mt-0.5 flex flex-col gap-0.5"
      >
        <SidebarItem
          href={PATHS.toDo.list}
          label={t('toDo')}
          hint={criticalCount > 0 ? t('critical', { count: criticalCount }) : undefined}
          badge={
            criticalCount > 0 && (
              <Tag tone="critical">
                <span aria-hidden="true">{criticalCount}</span>
                <span className="sr-only">{t('critical', { count: criticalCount })}</span>
              </Tag>
            )
          }
          icon={<Inbox />}
        />
        <SidebarItem href={PATHS.projects.list} label={t('projects')} icon={<Folder />} />
        <SidebarItem href={PATHS.services.list} label={t('services')} icon={<Layers />} />
        <div className="max-tablet:hidden">
          <SidebarItem href={PATHS.map.overview} label={t('map')} icon={<Network />} />
        </div>
      </nav>
      <div className="max-tablet:mt-0 max-tablet:ml-auto max-tablet:flex-row mt-auto flex flex-col gap-0.5">
        {scanButton}
        <hr className="max-tablet:hidden mx-2.5 my-1.5" />
        <SidebarItem href={PATHS.settings.list} label={t('settings')} icon={<Settings />} />
      </div>
    </aside>
  )
}
