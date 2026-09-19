import type { Metadata } from 'next'

import { WifiOffIcon } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Sin conexión',
}

export default function PaginaSinConexion() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-muted">
        <WifiOffIcon className="size-6 text-muted-foreground" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Sin conexión</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          No pudimos cargar esta página. Revisa tu conexión e inténtalo de nuevo.
        </p>
      </div>
    </main>
  )
}
