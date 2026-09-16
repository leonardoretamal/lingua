'use client'

import { ThemeProvider } from 'next-themes'
import type { ReactNode } from 'react'

import { Toaster } from '@lingua/ui/components/toast'

interface PropsProveedores {
  children: ReactNode
}

export function Proveedores({ children }: PropsProveedores) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <Toaster>{children}</Toaster>
    </ThemeProvider>
  )
}
