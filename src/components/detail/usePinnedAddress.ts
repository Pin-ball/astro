import { usePathname, useRouter } from 'next/navigation'

export function usePinnedAddress(address: string): () => void {
  const pathname = usePathname()
  const router = useRouter()

  return () => {
    if (!pathname.endsWith(address)) router.replace(address)
  }
}
