import Link from 'next/link'
import { Suspense } from 'react'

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
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="flex h-16 items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/panel" aria-label="Lingua, ir al panel">
          <Logo />
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <Suspense fallback={<Skeleton className="h-6 w-20" />}>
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
