import { requireOwner } from '@src/access/requireOwner'

export default async function MapPage() {
  await requireOwner()

  return null
}
