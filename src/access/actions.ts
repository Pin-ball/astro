'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { SIGN_IN_PATH } from './paths'
import { access } from './server'

export async function signIn(): Promise<void> {
  const start = await access?.startSignIn(await headers())
  redirect(start?.url ?? SIGN_IN_PATH)
}

export async function signOut(): Promise<void> {
  await access?.signOut(await headers())
  redirect(SIGN_IN_PATH)
}
