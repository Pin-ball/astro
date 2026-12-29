import type { MouseEvent, PointerEvent } from 'react'
import { useRef, useState } from 'react'

export const CLOSED_WIDTH_PX = 56
export const OPEN_WIDTH_PX = 216
const CLICK_TOLERANCE_PX = 4
const SWITCH_DISTANCE_PX = 48

type Drag = {
  readonly pointerId: number
  readonly startX: number
}

type HandleProps = {
  readonly onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void
  readonly onPointerMove: (event: PointerEvent<HTMLButtonElement>) => void
  readonly onPointerUp: (event: PointerEvent<HTMLButtonElement>) => void
  readonly onLostPointerCapture: () => void
  readonly onClick: (event: MouseEvent<HTMLButtonElement>) => void
}

export function useSidebarDrag(
  isOpen: boolean,
  onToggle: () => void,
): { readonly width: number | null; readonly handleProps: HandleProps } {
  const [width, setWidth] = useState<number | null>(null)
  const drag = useRef<Drag | null>(null)
  const hasMoved = useRef(false)

  return {
    width,
    handleProps: {
      onPointerDown: ({ button, clientX, currentTarget, pointerId }) => {
        if (button !== 0) return

        currentTarget.setPointerCapture(pointerId)
        drag.current = { pointerId, startX: clientX }
        hasMoved.current = false
      },

      onPointerMove: ({ clientX, pointerId }) => {
        if (drag.current?.pointerId !== pointerId) return

        const distance = clientX - drag.current.startX
        if (Math.abs(distance) > CLICK_TOLERANCE_PX) hasMoved.current = true
        if (!hasMoved.current) return

        const startWidth = isOpen ? OPEN_WIDTH_PX : CLOSED_WIDTH_PX
        setWidth(Math.min(OPEN_WIDTH_PX, Math.max(CLOSED_WIDTH_PX, startWidth + distance)))
      },

      onPointerUp: ({ clientX, pointerId }) => {
        if (drag.current?.pointerId !== pointerId) return

        const distance = clientX - drag.current.startX
        const switchDistance = isOpen ? -distance : distance
        if (hasMoved.current && switchDistance > SWITCH_DISTANCE_PX) onToggle()
      },

      onLostPointerCapture: () => {
        drag.current = null
        setWidth(null)
      },

      onClick: ({ detail }) => {
        const isDragEnd = detail > 0 && hasMoved.current
        if (!isDragEnd) onToggle()
      },
    },
  }
}
