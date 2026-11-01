import { withSentryConfig } from '@sentry/nextjs/config'
import withSerwistInit from '@serwist/next'
import type { NextConfig } from 'next'

const revision = process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now())

const conPwa = withSerwistInit({
  swSrc: 'app/sw.ts',
  swDest: 'public/sw.js',
  register: true,
  disable: process.env.NODE_ENV === 'development',
  cacheOnNavigation: false,
  additionalPrecacheEntries: [{ url: '/~offline', revision }],
  exclude: [/^static\/media\//],
})

const configuracionNext: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@lingua/ui', '@lingua/config', '@lingua/types', '@lingua/db'],
  serverExternalPackages: ['pino'],
}

export default withSentryConfig(conPwa(configuracionNext), {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: '/monitoring',
  sourcemaps: {
    disable: !process.env.SENTRY_AUTH_TOKEN,
  },
})
