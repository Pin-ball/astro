import { requireOwner } from '@src/access/requireOwner'
import { AppearanceSettings } from '@src/components/settings/AppearanceSettings'
import { readPreferences } from '@src/preferences/readPreferences'

export default async function AppearancePage() {
  await requireOwner()
  return <AppearanceSettings {...(await readPreferences())} />
}
