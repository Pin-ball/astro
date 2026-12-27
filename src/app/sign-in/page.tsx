import { signIn } from '@src/access/actions'
import { HOME_PATH } from '@src/access/paths'
import { isOwner } from '@src/access/requireOwner'
import { access } from '@src/access/server'
import icon from '@src/app/icon.svg'
import type { Metadata } from 'next'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

function errorMessageKey(code: string): 'notOwner' | 'cancelled' | 'failed' {
  switch (code) {
    case 'not_owner':
      return 'notOwner'
    case 'access_denied':
      return 'cancelled'
    default:
      return 'failed'
  }
}

async function SignInUnavailable() {
  const t = await getTranslations('SignIn')
  return <p className="text-sm">{t('unavailable')}</p>
}

async function SignInForm({ errorCode }: { errorCode: string | undefined }) {
  const t = await getTranslations('SignIn')

  return (
    <form action={signIn} className="flex flex-col gap-3">
      {errorCode && (
        <p role="alert" className="text-destructive text-sm">
          {t(errorMessageKey(errorCode))}
        </p>
      )}
      <button
        type="submit"
        className="bg-primary text-primary-foreground focus-visible:outline-ring h-10 cursor-pointer rounded-md px-4 text-sm font-medium hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {t('submit')}
      </button>
    </form>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('SignIn')
  return { title: t('title') }
}

export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  if (await isOwner()) redirect(HOME_PATH)

  const { error } = await searchParams
  const errorCode = Array.isArray(error) ? error[0] : error

  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="flex w-full max-w-xs flex-col gap-6">
        <header className="flex items-center gap-3">
          <Image src={icon} alt="" width={32} height={32} unoptimized />
          <h1 className="text-xl font-semibold">Astro</h1>
        </header>
        {access ? <SignInForm errorCode={errorCode} /> : <SignInUnavailable />}
      </div>
    </main>
  )
}
