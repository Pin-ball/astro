import type { TileSize } from '@src/components/ui/Tile'
import { Tile } from '@src/components/ui/Tile'
import type { ProjectLook } from '@src/domain/projectLook'
import { ProjectKindIcon } from './ProjectKindIcon'

type ProjectIconProps = {
  readonly look: ProjectLook
  readonly size?: TileSize
}

export function ProjectIcon({ look: { kind, color }, size }: ProjectIconProps) {
  return (
    <Tile size={size} color={`var(--project-${color})`}>
      <ProjectKindIcon kind={kind} />
    </Tile>
  )
}
