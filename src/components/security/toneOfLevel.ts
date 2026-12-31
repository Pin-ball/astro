import type { TagTone } from '@src/components/ui/Tag'
import type { Level } from '@src/domain/attention'

export function toneOfLevel(level: Level): TagTone {
  return level === 'info' ? 'neutral' : level
}
