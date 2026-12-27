import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const HTTPS_ONLY_HEADER = { key: 'Strict-Transport-Security', value: 'max-age=63072000' }

const SECURITY_HEADERS = [
  ...(process.env.NODE_ENV === 'development' ? [] : [HTTPS_ONLY_HEADER]),
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'same-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

const nextConfig: NextConfig = {
  reactCompiler: true,
  poweredByHeader: false,
  headers: async () => [{ source: '/:path*', headers: SECURITY_HEADERS }],
}

const withTranslations = createNextIntlPlugin('./src/i18n/request.ts')

export default withTranslations(nextConfig)
