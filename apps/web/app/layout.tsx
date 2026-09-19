import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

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
    apple: '/icons/apple-touch-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F7FBF8' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0B0F' },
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
