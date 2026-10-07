import { Suspense } from 'react'
import Link from 'next/link'

import { Logo } from '@lingua/ui/components/logo'
import { Skeleton } from '@lingua/ui/components/skeleton'

import { BotonCerrarSesion } from '@/components/boton-cerrar-sesion'
import { BotonTema } from '@/components/boton-tema'

import { NivelXp } from './nivel-xp'

interface PropsEncabezadoPrincipal {
  usuarioId: string
  nombre: string
}

export function EncabezadoPrincipal({ usuarioId, nombre }: PropsEncabezadoPrincipal) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <Link href="/panel" aria-label="Lingua, ir al panel" className="shrink-0">
          <Logo />
        </Link>
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          <Suspense fallback={<Skeleton className="h-8 w-24 rounded-full" />}>
            <NivelXp usuarioId={usuarioId} />
          </Suspense>
          <span className="hidden max-w-40 truncate text-sm text-muted-foreground lg:inline">
            {nombre}
          </span>
          <BotonCerrarSesion />
          <BotonTema />
        </div>
      </div>
    </header>
  )
}
