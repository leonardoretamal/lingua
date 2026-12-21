import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { AnilloProgreso } from '@lingua/ui/components/anillo-progreso'
import { Button } from '@lingua/ui/components/button'
import { Revelar } from '@lingua/ui/components/revelar'
import { EncabezadoSeccion } from '@lingua/ui/components/encabezado-seccion'
import { TarjetaDato } from '@lingua/ui/components/tarjeta-dato'
import {
  ArrowRightIcon,
  BookCheckIcon,
  CalendarDaysIcon,
  ClockIcon,
  LayersIcon,
  RouteIcon,
} from 'lucide-react'
import Link from 'next/link'

import { MapaRecorridoNiveles } from '@/components/panel/mapa-niveles'
import { TarjetaRachaPanel } from '@/components/racha/tarjeta-racha-panel'
import {
  obtenerMapaNiveles,
  obtenerResumenProteccionRacha,
  obtenerSugerenciaSesion,
} from '@/lib/panel'
import { formatearPorcentaje, resumirAvanceCurso } from '@/lib/porcentaje-avance'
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

  const [mapa, sugerencia, resumenProteccion] = await Promise.all([
    obtenerMapaNiveles(sesion.user.id),
    obtenerSugerenciaSesion(sesion.user.id),
    obtenerResumenProteccionRacha(sesion.user.id),
  ])

  const nivelesConContenido = mapa.niveles.filter((nivel) => !nivel.esFuturo)
  const { leccionesCompletadas, leccionesTotales, porcentaje } = resumirAvanceCurso(mapa.niveles)
  const nivelesCompletados = nivelesConContenido.filter(
    (nivel) => nivel.estado === 'completado',
  ).length
  const todosCompletados =
    nivelesConContenido.length > 0 &&
    nivelesConContenido.every((nivel) => nivel.estado === 'completado')
  const codigoNivelActual = mapa.nivelActual?.nivelCefr ?? (todosCompletados ? 'Completo' : 'A0')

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
            <AnilloProgreso valor={porcentaje} tamano={104} grosor={9} etiqueta="Avance del curso">
              <span className="text-2xl leading-none font-semibold">
                {formatearPorcentaje(porcentaje)}
              </span>
              <span className="text-[0.65rem] text-muted-foreground">del curso</span>
            </AnilloProgreso>
            <p className="text-sm text-muted-foreground">
              Llevas <span className="font-medium text-foreground">{leccionesCompletadas}</span> de{' '}
              <span className="font-medium text-foreground">{leccionesTotales}</span> lecciones (
              {formatearPorcentaje(porcentaje)} completado). Sigue así y desbloquea el siguiente
              nivel.
            </p>
          </div>
        </div>
      </Revelar>

      <Revelar retraso={0.05}>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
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

      <Revelar retraso={0.07}>
        <TarjetaRachaPanel resumen={resumenProteccion} />
      </Revelar>

      <Revelar retraso={0.08}>
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <CalendarDaysIcon className="size-5" aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="font-display text-lg leading-snug font-semibold tracking-tight">
                {sugerencia.tocaHoy ? 'Tu sesión de hoy' : 'Próxima sesión'}
              </h2>
              <p className="text-sm text-muted-foreground">
                {sugerencia.tocaHoy
                  ? sugerencia.leccion
                    ? `${sugerencia.leccion.titulo} · ${sugerencia.leccion.unidadTitulo}`
                    : 'Ya completaste todas las lecciones disponibles.'
                  : `Hoy descansas. Te toca el ${sugerencia.etiquetaDia}${
                      sugerencia.diasHasta === 1 ? '' : `, en ${sugerencia.diasHasta} días`
                    }.`}
              </p>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ClockIcon className="size-3.5" aria-hidden="true" />
                Sesiones de {sugerencia.minutosSesion} minutos,{' '}
                {sugerencia.leccionesPorSesion === 1
                  ? '1 lección por sesión'
                  : `${sugerencia.leccionesPorSesion} lecciones por sesión`}
              </span>
            </div>
          </div>
          {sugerencia.tocaHoy && sugerencia.leccion ? (
            <Button
              className="shrink-0 rounded-full"
              nativeButton={false}
              render={<Link href={`/lecciones/${sugerencia.leccion.slug}`} />}
            >
              Empezar
              <ArrowRightIcon className="size-4" aria-hidden="true" />
            </Button>
          ) : null}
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
