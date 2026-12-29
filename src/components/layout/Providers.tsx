'use client'

import { CSPProvider } from '@base-ui/react/csp-provider'
import { Tooltip } from '@base-ui/react/tooltip'
import { Toasts } from '@src/components/ui/Toasts'
import { WorkspaceProvider } from '@src/components/workspace/WorkspaceProvider'
import type { ReactNode } from 'react'

const TOOLTIP_DELAY_MS = 300

export function Providers({ children }: { children: ReactNode }) {
  return (
    <CSPProvider disableStyleElements>
      <Tooltip.Provider delay={TOOLTIP_DELAY_MS}>
        <WorkspaceProvider>
          <Toasts>{children}</Toasts>
        </WorkspaceProvider>
      </Tooltip.Provider>
    </CSPProvider>
  )
}
