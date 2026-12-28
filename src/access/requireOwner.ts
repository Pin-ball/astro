import 'server-only'
import { PATHS } from '@src/paths'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { access } from './server'

export const isOwner = cache(async (): Promise<boolean> => {
  const session = await access?.checkSession(await headers())
  return session?.isOwner ?? false
})

export async function requireOwner(): Promise<void> {
  if (!(await isOwner())) redirect(PATHS.signIn)
}
