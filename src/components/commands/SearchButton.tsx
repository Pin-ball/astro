'use client'

import { SidebarItem } from '@src/components/layout/SidebarItem'
import { Search } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useOpenPalette } from './CommandProvider'

export function SearchButton() {
  const t = useTranslations('Search')
  const openPalette = useOpenPalette()

  return <SidebarItem label={t('title')} hint="Ctrl K" icon={<Search />} onClick={openPalette} />
}
