import type { TileSize } from '@src/components/ui/Tile'
import { Tile } from '@src/components/ui/Tile'
import { Folder } from 'lucide-react'

type ProjectIconProps = {
  readonly name: string
  readonly size?: TileSize
}

export function ProjectIcon({ name, size }: ProjectIconProps) {
  const [initial] = name.trim()

  return <Tile size={size}>{initial ?? <Folder />}</Tile>
}
