'use client'

import dynamic from 'next/dynamic'

const Toolbar =
  process.env.NODE_ENV === 'development'
    ? dynamic(() => import('agentation').then(({ Agentation }) => Agentation), { ssr: false })
    : null

export function FeedbackToolbar() {
  return Toolbar && <Toolbar />
}
