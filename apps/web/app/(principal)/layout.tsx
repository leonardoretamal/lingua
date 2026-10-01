import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { FondoApp } from '@/components/decoracion/fondo-app'
import { EncabezadoPrincipal } from '@/components/panel/encabezado-principal'
import { NavPrincipal } from '@/components/panel/nav-principal'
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
      <FondoApp />
      <EncabezadoPrincipal usuarioId={sesion.user.id} nombre={sesion.user.name} />
      <div className="flex flex-1">
        <NavPrincipal />
        <main className="min-w-0 flex-1 px-4 pb-28 pt-6 sm:px-6 md:pb-10">{children}</main>
      </div>
      <footer className="border-t px-6 py-4 pb-24 text-center text-xs text-muted-foreground md:pb-4">
        Lingua
      </footer>
    </div>
  )
}
