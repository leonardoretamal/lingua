import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { AnilloProgreso } from '@lingua/ui/components/anillo-progreso'
import { Revelar } from '@lingua/ui/components/revelar'
import { EncabezadoSeccion } from '@lingua/ui/components/encabezado-seccion'
import { TarjetaDato } from '@lingua/ui/components/tarjeta-dato'
import { BookCheckIcon, LayersIcon, RouteIcon } from 'lucide-react'

import { MapaRecorridoNiveles } from '@/components/panel/mapa-niveles'
import { obtenerMapaNiveles } from '@/lib/panel'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Panel',
}

const TARJETA_ESTADISTICA =
  'max-sm:flex-col max-sm:items-start max-sm:gap-1.5 max-sm:p-3 max-sm:[&>span:first-child]:hidden'

export default async function PaginaPanel() {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const mapa = await obtenerMapaNiveles(sesion.user.id)

  const nivelesConContenido = mapa.niveles.filter((nivel) => !nivel.esFuturo)
  const leccionesTotales = nivelesConContenido.reduce(
    (total, nivel) => total + nivel.leccionesTotales,
    0,
  )
  const leccionesCompletadas = nivelesConContenido.reduce(
    (total, nivel) => total + nivel.leccionesCompletadas,
    0,
  )
  const porcentaje =
    leccionesTotales > 0 ? Math.round((leccionesCompletadas / leccionesTotales) * 100) : 0
  const nivelesCompletados = nivelesConContenido.filter(
    (nivel) => nivel.estado === 'completado',
  ).length
  const codigoNivelActual = mapa.nivelActual?.nivelCefr ?? 'A0'

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Revelar>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-wide text-primary uppercase">
              Tu recorrido
            </span>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Hola, {sesion.user.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              Toca cualquier nivel para ver sus unidades y continuar donde quedaste.
            </p>
          </div>
          <div className="flex items-center gap-5 rounded-xl border border-border bg-card p-4 shadow-sm">
            <AnilloProgreso valor={porcentaje} tamano={104} grosor={9}>
              <span className="text-2xl leading-none font-semibold">{porcentaje}%</span>
              <span className="text-[0.65rem] text-muted-foreground">del curso</span>
            </AnilloProgreso>
            <p className="text-sm text-muted-foreground">
              Llevas <span className="font-medium text-foreground">{leccionesCompletadas}</span> de{' '}
              <span className="font-medium text-foreground">{leccionesTotales}</span> lecciones.
              Sigue así y desbloquea el siguiente nivel.
            </p>
          </div>
        </div>
      </Revelar>

      <Revelar retraso={0.05}>
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <TarjetaDato
            icono={<RouteIcon aria-hidden="true" />}
            valor={codigoNivelActual}
            etiqueta="Nivel actual"
            tono="primary"
            className={TARJETA_ESTADISTICA}
          />
          <TarjetaDato
            icono={<BookCheckIcon aria-hidden="true" />}
            valor={`${leccionesCompletadas}/${leccionesTotales}`}
            etiqueta="Lecciones hechas"
            tono="success"
            className={TARJETA_ESTADISTICA}
          />
          <TarjetaDato
            icono={<LayersIcon aria-hidden="true" />}
            valor={`${nivelesCompletados}/${nivelesConContenido.length}`}
            etiqueta="Niveles"
            tono="periwinkle"
            className={TARJETA_ESTADISTICA}
          />
        </div>
      </Revelar>

      <div className="flex flex-col gap-4">
        <Revelar retraso={0.1}>
          <EncabezadoSeccion
            id="mapa-recorrido"
            kicker="Mapa"
            titulo="Tu recorrido"
            descripcion="Cada nivel abre sus unidades y lecciones a medida que avanzas. Las pruebas de nivel cierran cada etapa."
          />
        </Revelar>
        <MapaRecorridoNiveles mapa={mapa} />
      </div>
    </div>
  )
}
