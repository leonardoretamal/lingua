import Link from 'next/link'

import { Button } from '@lingua/ui/components/button'

import { Encabezado } from '@/components/encabezado'
import { obtenerSesion } from '@/lib/sesion'

export default async function PaginaInicio() {
  const sesion = await obtenerSesion()

  return (
    <div className="flex min-h-dvh flex-col">
      <Encabezado />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-5 px-6 pb-24 text-center">
        <span className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
          Coreano A1 en preparación
        </span>
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Aprende coreano desde cero
        </h1>
        <p className="max-w-md text-balance text-muted-foreground">
          Frases útiles para el día a día y gramática explicada a fondo, pensadas para
          hispanohablantes.
        </p>
        {sesion ? (
          <Button nativeButton={false} render={<Link href="/panel" />}>
            Ir a la app
          </Button>
        ) : (
          <Button nativeButton={false} render={<Link href="/registro" />}>
            Empieza ahora
          </Button>
        )}
      </main>
      <footer className="px-4 py-6 text-center text-xs text-muted-foreground sm:px-6">
        Lingua
      </footer>
    </div>
  )
}
