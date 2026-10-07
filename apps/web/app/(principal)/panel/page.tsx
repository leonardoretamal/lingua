import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { Grano } from '@lingua/ui/components/grano'
import { Mascota } from '@lingua/ui/components/mascota'
import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
import { ProgressRing } from '@lingua/ui/components/progress-ring'
import { Revelar } from '@lingua/ui/components/revelar'
import { SectionHeading } from '@lingua/ui/components/section-heading'
import { StatCard } from '@lingua/ui/components/stat-card'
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
        <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-linear-to-br from-primary/12 via-card to-accent/40 p-6 shadow-flotante sm:p-7">
          <FondoMesh className="z-0" />
          <Grano />
          <PatronCoreano className="pointer-events-none absolute -top-10 -right-10 z-0 size-48 text-primary opacity-[0.06]" />
          <div className="relative z-10 flex items-start gap-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                Tu recorrido
              </span>
              <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance">
                Hola, {sesion.user.name}
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                Toca cualquier nivel para ver sus unidades y continuar donde quedaste.
              </p>
            </div>
            <Mascota
              tamano={88}
              expresion="feliz"
              titulo="Mascota de Lingua"
              className="hidden animate-flotar sm:block"
            />
          </div>
          <div className="relative z-10 mt-6 flex items-center gap-5 rounded-2xl border border-border/60 bg-card/70 p-4 backdrop-blur-sm">
            <ProgressRing valor={porcentaje} tamano={104} grosor={9}>
              <span className="font-display text-2xl leading-none font-semibold">
                {porcentaje}%
              </span>
              <span className="text-[0.65rem] text-muted-foreground">del curso</span>
            </ProgressRing>
            <p className="text-sm text-muted-foreground">
              Llevas <span className="font-medium text-foreground">{leccionesCompletadas}</span> de{' '}
              <span className="font-medium text-foreground">{leccionesTotales}</span> lecciones.
              Sigue así y desbloquea el siguiente nivel.
            </p>
          </div>
        </section>
      </Revelar>

      <Revelar retraso={0.05}>
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <StatCard
            icono={<RouteIcon aria-hidden="true" />}
            valor={codigoNivelActual}
            etiqueta="Nivel actual"
            tono="primary"
            className={TARJETA_ESTADISTICA}
          />
          <StatCard
            icono={<BookCheckIcon aria-hidden="true" />}
            valor={`${leccionesCompletadas}/${leccionesTotales}`}
            etiqueta="Lecciones hechas"
            tono="success"
            className={TARJETA_ESTADISTICA}
          />
          <StatCard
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
          <SectionHeading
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
