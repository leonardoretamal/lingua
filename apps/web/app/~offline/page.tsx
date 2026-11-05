import type { Metadata } from 'next'

import { WifiOffIcon } from 'lucide-react'

import { BotonReintentar } from './boton-reintentar'

export const metadata: Metadata = {
  title: 'Sin conexión',
}

export default function PaginaSinConexion() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <WifiOffIcon className="size-5" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-bold tracking-tight">Sin conexión</h1>
        <p className="max-w-sm text-sm text-balance text-muted-foreground">
          No pudimos cargar esta página. Revisa tu conexión e inténtalo de nuevo.
        </p>
      </div>
      <BotonReintentar />
    </main>
  )
}
