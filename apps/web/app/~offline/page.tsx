import type { Metadata } from 'next'

import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { Grano } from '@lingua/ui/components/grano'
import { Mascota } from '@lingua/ui/components/mascota'

export const metadata: Metadata = {
  title: 'Sin conexión',
}

export default function PaginaSinConexion() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-5 overflow-hidden px-6 text-center">
      <FondoMesh />
      <Grano className="opacity-[0.04]" />

      <Mascota
        tamano={104}
        expresion="animo"
        titulo="Mascota de Lingua"
        className="animate-flotar"
      />
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Sin conexión</h1>
        <p className="max-w-sm text-sm text-balance text-muted-foreground">
          No pudimos cargar esta página. Revisa tu conexión e inténtalo de nuevo.
        </p>
      </div>
    </main>
  )
}
