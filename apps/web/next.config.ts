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
}

export default conPwa(configuracionNext)
