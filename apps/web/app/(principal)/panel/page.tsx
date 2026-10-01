import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
import { Revelar } from '@lingua/ui/components/revelar'

import { MapaRecorridoNiveles } from '@/components/panel/mapa-niveles'
import { obtenerMapaNiveles } from '@/lib/panel'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Panel',
}

export default async function PaginaPanel() {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const mapa = await obtenerMapaNiveles(sesion.user.id)

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Revelar>
        <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-linear-to-br from-primary/10 via-card to-accent/10 p-6 shadow-flotante">
          <PatronCoreano className="pointer-events-none absolute -top-8 -right-8 size-44 opacity-[0.08]" />
          <div className="relative flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">
              Tu recorrido
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">Hola, {sesion.user.name}</h1>
            <p className="text-sm text-muted-foreground">
              Toca cualquier nivel para ver sus unidades y continuar donde quedaste.
            </p>
          </div>
        </div>
      </Revelar>
      <MapaRecorridoNiveles mapa={mapa} />
    </div>
  )
}
