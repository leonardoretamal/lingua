import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import '@fontsource-variable/fraunces'
import '@fontsource-variable/fraunces/wght-italic.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/noto-sans-kr/400.css'
import '@fontsource/noto-sans-kr/500.css'
import '@fontsource/noto-sans-kr/600.css'
import '@fontsource/noto-sans-kr/700.css'
import '@lingua/ui/globals.css'

import { Proveedores } from '@/components/proveedores'

export const metadata: Metadata = {
  title: {
    default: 'Lingua',
    template: '%s | Lingua',
  },
  description: 'Aprende coreano desde cero, con gramática explicada para hispanohablantes.',
  applicationName: 'Lingua',
  appleWebApp: {
    capable: true,
    title: 'Lingua',
    statusBarStyle: 'default',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBF7F0' },
    { media: '(prefers-color-scheme: dark)', color: '#141118' },
  ],
}

interface PropsLayoutRaiz {
  children: ReactNode
}

export default function LayoutRaiz({ children }: PropsLayoutRaiz) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Proveedores>{children}</Proveedores>
      </body>
    </html>
  )
}
