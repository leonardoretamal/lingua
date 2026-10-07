import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { GlassCard } from '@lingua/ui/components/glass-card'
import { Grano } from '@lingua/ui/components/grano'
import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
import { Revelar } from '@lingua/ui/components/revelar'
import { SectionHeading } from '@lingua/ui/components/section-heading'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { BotonCompartir } from '@/components/estadisticas/boton-compartir'
import { ListaLogros } from '@/components/estadisticas/lista-logros'
import { TarjetaCongeladas } from '@/components/estadisticas/tarjeta-congeladas'
import { TarjetasResumen } from '@/components/estadisticas/tarjetas-resumen'
import { GraficaXp } from '@/components/panel/grafica-xp'
import { TarjetaMetaDiaria } from '@/components/panel/tarjeta-meta-diaria'
import { isFeatureEnabled } from '@/lib/feature-flags'
import { obtenerUsuarioXp, obtenerXpPorDia } from '@/lib/panel'
import { obtenerEstadisticas } from '@/lib/progreso'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Estadísticas',
}

export default async function PaginaEstadisticas() {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const [estadisticas, xpPorDia, preferencias, puedeCompartir] = await Promise.all([
    obtenerEstadisticas(sesion.user.id),
    obtenerXpPorDia(sesion.user.id, 30),
    obtenerUsuarioXp(sesion.user.id),
    isFeatureEnabled('compartir-progreso'),
  ])

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Revelar>
        <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-linear-to-br from-primary/12 via-card to-accent/40 p-6 shadow-flotante sm:p-7">
          <FondoMesh className="z-0" />
          <Grano />
          <PatronCoreano className="pointer-events-none absolute -top-10 -right-10 z-0 size-48 text-primary opacity-[0.06]" />
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                Tu progreso
              </span>
              <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance">
                Estadísticas
              </h1>
              <p className="max-w-xl text-sm text-muted-foreground">
                Tu progreso de los últimos 30 días.
              </p>
            </div>
            {puedeCompartir ? <BotonCompartir /> : null}
          </div>
        </section>
      </Revelar>

      <TarjetasResumen estadisticas={estadisticas} />

      <section aria-label="Detalle de progreso" className="grid gap-4 sm:grid-cols-2">
        <Revelar retraso={0.05} className="h-full">
          <TarjetaMetaDiaria usuarioId={sesion.user.id} />
        </Revelar>
        <Revelar retraso={0.1} className="h-full">
          <TarjetaCongeladas congeladas={preferencias.rachasCongeladas} />
        </Revelar>
      </section>

      <Revelar retraso={0.15}>
        <GlassCard className="flex flex-col gap-4 p-5">
          <SectionHeading
            kicker="Actividad"
            titulo="XP por día"
            descripcion="Actividad de los últimos 30 días."
          />
          <GraficaXp datos={xpPorDia} />
        </GlassCard>
      </Revelar>

      <ListaLogros logros={estadisticas.logros} />
    </div>
  )
}
