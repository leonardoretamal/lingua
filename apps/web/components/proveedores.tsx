'use client'

import { ThemeProvider } from 'next-themes'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import type { ReactNode } from 'react'

import { Toaster } from '@lingua/ui/components/toast'
import { TooltipProvider } from '@lingua/ui/components/tooltip'

interface PropsProveedores {
  children: ReactNode
}

export function Proveedores({ children }: PropsProveedores) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      themes={['light', 'dark', 'verde']}
    >
      <NuqsAdapter>
        <TooltipProvider delay={200}>
          <Toaster>{children}</Toaster>
        </TooltipProvider>
      </NuqsAdapter>
    </ThemeProvider>
  )
}
