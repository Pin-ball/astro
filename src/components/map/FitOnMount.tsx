import type { FitViewOptions } from '@xyflow/react'
import { useReactFlow } from '@xyflow/react'
import { useEffect } from 'react'

export function FitOnMount({ options }: { options: FitViewOptions }) {
  const { fitView } = useReactFlow()

  useEffect(() => {
    fitView(options)
  }, [fitView, options])

  return null
}
