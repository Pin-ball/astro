import type { TileSize } from '@src/components/ui/Tile'
import { Tile } from '@src/components/ui/Tile'
import type { KnownService } from '@src/domain/service'
import { Layers } from 'lucide-react'
import { SERVICE_LOGOS } from './serviceLogos'

type ServiceIconProps = {
  readonly service: Pick<KnownService, 'catalogKey' | 'name'>
  readonly size?: TileSize
}

export function ServiceIcon({ service, size }: ServiceIconProps) {
  const logo = SERVICE_LOGOS.get(service.catalogKey ?? '')
  const [initial] = service.name.trim()

  return (
    <Tile size={size}>
      {logo ? (
        <svg viewBox="0 0 24 24" fill={logo.color} aria-hidden="true">
          <path d={logo.path} />
        </svg>
      ) : (
        (initial ?? <Layers />)
      )}
    </Tile>
  )
}
