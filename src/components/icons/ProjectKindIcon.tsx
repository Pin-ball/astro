import type { ProjectKind } from '@src/domain/projectLook'
import { AppWindow, Box, Gamepad2, Globe, Server, Smartphone, Terminal } from 'lucide-react'

const KIND_ICONS = {
  website: Globe,
  webApp: AppWindow,
  mobileApp: Smartphone,
  api: Server,
  cli: Terminal,
  game: Gamepad2,
  other: Box,
}

export function ProjectKindIcon({ kind }: { kind: ProjectKind | null }) {
  const Icon = KIND_ICONS[kind ?? 'other']

  return <Icon />
}
