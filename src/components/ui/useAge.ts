import { useFormatter, useNow } from 'next-intl'
import { useEffect, useState } from 'react'

type AgeStyle = 'short' | 'long'

const REFRESH_INTERVAL_MS = 60_000

export function useAge(style: AgeStyle): (date: Date) => string {
  const format = useFormatter()
  const [now, setNow] = useState(useNow())

  useEffect(() => {
    function refresh(): void {
      setNow(new Date())
    }

    refresh()
    const timer = setInterval(refresh, REFRESH_INTERVAL_MS)

    return () => clearInterval(timer)
  }, [])

  return (date) =>
    format.relativeTime(date, { now: Math.max(date.getTime(), now.getTime()), style })
}
