'use client'

import { ThemeProvider } from 'next-themes'
import type { ReactNode } from 'react'

interface PropsProveedores {
  children: ReactNode
}

export function Proveedores({ children }: PropsProveedores) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </ThemeProvider>
  )
}
