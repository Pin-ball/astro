import { chooseListWidth, resetListWidth } from '@src/actions/preferences'
import { useReportFailure } from '@src/components/forms/useReportFailure'
import { limitListWidth } from '@src/preferences/listWidth'
import type { KeyboardEvent, PointerEvent, RefObject } from 'react'
import { useRef, useState } from 'react'
import { useListWidth } from './ListWidthProvider'

const CLICK_TOLERANCE_PX = 4
const KEY_STEPS_PX = new Map([
  ['ArrowLeft', -16],
  ['ArrowRight', 16],
])

type Drag = {
  readonly pointerId: number
  readonly startX: number
  readonly startWidth: number
  readonly width: number | null
}

type HandleProps = {
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void
  readonly onLostPointerCapture: () => void
  readonly onDoubleClick: () => void
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void
  readonly onKeyUp: (event: KeyboardEvent<HTMLElement>) => void
}

export function useListResize(listRef: RefObject<HTMLElement | null>): {
  readonly isDragging: boolean
  readonly handleProps: HandleProps
} {
  const { width: chosenWidth, setWidth } = useListWidth()
  const reportFailure = useReportFailure()
  const [isDragging, setIsDragging] = useState(false)
  const drag = useRef<Drag | null>(null)

  function save(width: number): void {
    chooseListWidth(width).catch(reportFailure)
  }

  function reset(): void {
    setWidth(null)
    resetListWidth().catch(reportFailure)
  }

  return {
    isDragging,
    handleProps: {
      onPointerDown: ({ button, clientX, currentTarget, pointerId }) => {
        if (button !== 0 || !listRef.current) return

        currentTarget.setPointerCapture(pointerId)
        drag.current = {
          pointerId,
          startX: clientX,
          startWidth: listRef.current.offsetWidth,
          width: null,
        }
      },

      onPointerMove: ({ clientX, pointerId }) => {
        if (drag.current?.pointerId !== pointerId) return

        const distance = clientX - drag.current.startX
        if (drag.current.width === null && Math.abs(distance) <= CLICK_TOLERANCE_PX) return

        const width = limitListWidth(drag.current.startWidth + distance)
        drag.current = { ...drag.current, width }
        setIsDragging(true)
        setWidth(width)
      },

      onLostPointerCapture: () => {
        const width = drag.current?.width ?? null
        drag.current = null
        setIsDragging(false)

        if (width !== null) save(width)
      },

      onDoubleClick: reset,

      onKeyDown: (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return
        if (event.key === 'Enter') reset()

        const step = KEY_STEPS_PX.get(event.key)
        if (step === undefined || !listRef.current) return

        event.preventDefault()
        setWidth(limitListWidth(listRef.current.offsetWidth + step))
      },

      onKeyUp: ({ key }) => {
        if (KEY_STEPS_PX.has(key) && chosenWidth !== null) save(chosenWidth)
      },
    },
  }
}
