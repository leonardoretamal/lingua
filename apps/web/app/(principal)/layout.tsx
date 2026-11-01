import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { FondoApp } from '@/components/decoracion/fondo-app'
import { BotonRetroceder } from '@/components/navegacion/boton-retroceder'
import { EncabezadoPrincipal } from '@/components/panel/encabezado-principal'
import { NavPrincipal } from '@/components/panel/nav-principal'
import { RestaurarScroll } from '@/components/restaurar-scroll'
import { SincronizarProgreso } from '@/components/sincronizar-progreso'
import { obtenerSesion } from '@/lib/sesion'

interface PropsLayoutPrincipal {
  children: ReactNode
}

export default async function LayoutPrincipal({ children }: PropsLayoutPrincipal) {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <SincronizarProgreso />
      <RestaurarScroll />
      <FondoApp />
      <EncabezadoPrincipal usuarioId={sesion.user.id} nombre={sesion.user.name} />
      <div className="flex flex-1">
        <NavPrincipal />
        <main className="min-w-0 flex-1 px-4 pt-6 pb-32 sm:px-6 md:pb-12 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">
            <BotonRetroceder />
            {children}
          </div>
        </main>
      </div>
      <footer className="hidden border-t border-border/50 px-6 py-4 text-center text-xs text-muted-foreground md:block">
        Lingua
      </footer>
    </div>
  )
}
