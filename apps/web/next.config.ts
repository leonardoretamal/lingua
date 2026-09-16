import type { NextConfig } from 'next'

const configuracionNext: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@lingua/ui', '@lingua/config', '@lingua/types', '@lingua/db'],
}

export default configuracionNext
