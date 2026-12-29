import { IconButton } from '@src/components/ui/IconButton'
import { Panel, useReactFlow } from '@xyflow/react'
import { Maximize, Minus, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'

export function MapControls({ onRecenter }: { onRecenter: () => void }) {
  const t = useTranslations('Map')
  const { zoomIn, zoomOut } = useReactFlow()

  return (
    <Panel position="bottom-left" className="bg-card flex gap-0.5 rounded-lg border p-0.5">
      <IconButton label={t('zoomOut')} onClick={() => zoomOut()}>
        <Minus />
      </IconButton>
      <IconButton label={t('zoomIn')} onClick={() => zoomIn()}>
        <Plus />
      </IconButton>
      <IconButton label={t('recenter')} onClick={onRecenter}>
        <Maximize />
      </IconButton>
    </Panel>
  )
}
