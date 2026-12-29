'use client'

import { signOut } from '@src/access/actions'
import { PATHS } from '@src/paths'
import { Folder, Layers, LogOut, Settings } from 'lucide-react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Logo } from './Logo'
import { SidebarItem } from './SidebarItem'

export function Sidebar({ scanButton }: { scanButton: ReactNode }) {
  const t = useTranslations('Sidebar')

  return (
    <aside className="max-desktop:px-2 max-tablet:flex-row max-tablet:py-1.5 flex flex-col gap-0.5 px-2.5 py-3.5">
      <Link
        href={PATHS.home}
        className="max-desktop:justify-center max-desktop:px-1.5 flex h-9 items-center gap-2.25 rounded-lg px-2.5 text-[15px] font-semibold"
      >
        <Logo />
        <span className="max-desktop:sr-only">Astro</span>
      </Link>
      <nav
        aria-label={t('label')}
        className="max-tablet:mt-0 max-tablet:flex-row mt-3.5 flex flex-col gap-0.5"
      >
        <SidebarItem href={PATHS.projects.list} label={t('projects')} icon={<Folder />} />
        <SidebarItem href={PATHS.services.list} label={t('services')} icon={<Layers />} />
      </nav>
      <div className="max-tablet:mt-0 max-tablet:ml-auto max-tablet:flex-row mt-auto flex flex-col gap-0.5">
        {scanButton}
        <SidebarItem href={PATHS.settings.list} label={t('settings')} icon={<Settings />} />
        <form action={signOut}>
          <SidebarItem label={t('signOut')} icon={<LogOut />} />
        </form>
      </div>
    </aside>
  )
}
