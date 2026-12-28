import { Folder } from 'lucide-react'
import type { TileSize } from '../ui/Tile'
import { Tile } from '../ui/Tile'

type ProjectIconProps = {
  readonly name: string
  readonly size?: TileSize
}

export function ProjectIcon({ name, size }: ProjectIconProps) {
  const [initial] = name.trim()

  return <Tile size={size}>{initial ?? <Folder />}</Tile>
}
