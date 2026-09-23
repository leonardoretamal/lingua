import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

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
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Hola, {sesion.user.name}</h1>
        <p className="text-sm text-muted-foreground">
          Explora tu recorrido completo. Toca cualquier nivel para ver sus unidades y lecciones.
        </p>
      </div>
      <MapaRecorridoNiveles mapa={mapa} />
    </div>
  )
}
