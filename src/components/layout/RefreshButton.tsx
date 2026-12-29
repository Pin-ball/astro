'use client'

import { Button } from '@src/components/ui/Button'
import { RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

export function RefreshButton({ label }: { label: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  return (
    <Button disabled={isPending} onClick={() => startTransition(() => router.refresh())}>
      <RefreshCw className={isPending ? 'animate-spin' : undefined} />
      {label}
    </Button>
  )
}
