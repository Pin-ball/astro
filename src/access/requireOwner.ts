import 'server-only'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { SIGN_IN_PATH } from './paths'
import { access } from './server'

export const isOwner = cache(async (): Promise<boolean> => {
  const session = await access?.checkSession(await headers())
  return session?.isOwner ?? false
})

export async function requireOwner(): Promise<void> {
  if (!(await isOwner())) redirect(SIGN_IN_PATH)
}
