import Link from 'next/link'

import { Button } from '@lingua/ui/components/button'
import { Logo } from '@lingua/ui/components/logo'

import { obtenerSesion } from '@/lib/sesion'

import { BotonCerrarSesion } from './boton-cerrar-sesion'
import { BotonTema } from './boton-tema'

export async function Encabezado() {
  const sesion = await obtenerSesion()

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between gap-2 border-b border-border/60 bg-background/80 px-4 py-3 backdrop-blur-md sm:px-6">
      <Link href="/" aria-label="Lingua, ir al inicio">
        <Logo />
      </Link>
      <div className="flex items-center gap-2">
        {sesion ? (
          <>
            <span className="hidden max-w-40 truncate text-sm text-muted-foreground sm:inline">
              {sesion.user.name}
            </span>
            <Button size="sm" nativeButton={false} render={<Link href="/panel" />}>
              Ir a la app
            </Button>
            <BotonCerrarSesion />
          </>
        ) : (
          <>
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href="/iniciar-sesion" />}
            >
              Iniciar sesión
            </Button>
            <Button size="sm" nativeButton={false} render={<Link href="/registro" />}>
              Crear cuenta
            </Button>
          </>
        )}
        <BotonTema />
      </div>
    </header>
  )
}
