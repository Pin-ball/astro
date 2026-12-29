import 'server-only'
import { PATHS } from '@src/paths'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import type { Owner } from './createAccess'
import { access } from './server'

const findOwner = cache(async (): Promise<Owner | null> => {
  const session = await access?.checkSession(await headers())
  return session?.owner ?? null
})

export async function isOwner(): Promise<boolean> {
  return (await findOwner()) !== null
}

export async function requireOwner(): Promise<Owner> {
  return (await findOwner()) ?? redirect(PATHS.signIn)
}
