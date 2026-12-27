import { createGuard } from '@src/access/createGuard'
import { access } from '@src/access/server'

export const proxy = createGuard(access, process.env.NODE_ENV === 'development')

export const config = {
  matcher: '/((?!_next/static/).*)',
}
