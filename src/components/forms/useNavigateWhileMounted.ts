import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

export function useNavigateWhileMounted(): (address: string) => void {
  const router = useRouter()
  const isMounted = useRef(false)

  useEffect(() => {
    isMounted.current = true

    return () => {
      isMounted.current = false
    }
  }, [])

  return (address) => {
    if (isMounted.current) router.push(address)
  }
}
