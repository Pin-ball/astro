'use client'

import { CSPProvider } from '@base-ui/react/csp-provider'
import { Tooltip } from '@base-ui/react/tooltip'
import type { ReactNode } from 'react'
import { Toasts } from '../ui/Toasts'
import { WorkspaceProvider } from '../workspace/WorkspaceProvider'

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
