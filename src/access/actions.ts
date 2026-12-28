'use server'

import { PATHS } from '@src/paths'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { access } from './server'

export async function signIn(): Promise<void> {
  const start = await access?.startSignIn(await headers())
  redirect(start?.url ?? PATHS.signIn)
}

export async function signOut(): Promise<void> {
  await access?.signOut(await headers())
  redirect(PATHS.signIn)
}
