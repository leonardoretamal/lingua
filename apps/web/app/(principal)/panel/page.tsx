import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { BarraProgreso } from '@/components/panel/barra-progreso'
import { MapaRecorrido } from '@/components/panel/mapa-recorrido'
import { obtenerMapaCurso } from '@/lib/panel'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Panel',
}

export default async function PaginaPanel() {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const mapa = await obtenerMapaCurso(sesion.user.id)

  if (!mapa) {
    redirect('/iniciar-sesion')
  }

  const porcentaje =
    mapa.leccionesTotales > 0 ? mapa.leccionesCompletadas / mapa.leccionesTotales : 0

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Hola, {sesion.user.name}</h1>
          <p className="text-sm text-muted-foreground">
            {mapa.cursoTitulo}: sigue tu recorrido y toca cualquier lección para repasarla.
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Avance del nivel {mapa.nivelCefr}</span>
            <span>
              {mapa.leccionesCompletadas} de {mapa.leccionesTotales} lecciones
            </span>
          </div>
          <BarraProgreso progreso={porcentaje} />
        </div>
      </div>
      <MapaRecorrido mapa={mapa} />
    </div>
  )
}
