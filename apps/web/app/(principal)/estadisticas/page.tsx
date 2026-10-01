import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
import { Revelar } from '@lingua/ui/components/revelar'
import { BarChart3Icon } from 'lucide-react'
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
        <header className="relative overflow-hidden rounded-3xl border border-border/70 bg-linear-to-br from-primary/10 via-card to-accent/10 p-6 shadow-flotante">
          <PatronCoreano className="pointer-events-none absolute -top-8 -right-8 size-44 opacity-[0.08]" />
          <div className="relative flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-semibold tracking-tight">Estadísticas</h1>
              <p className="text-sm text-muted-foreground">Tu progreso de los últimos 30 días.</p>
            </div>
            {puedeCompartir ? <BotonCompartir /> : null}
          </div>
        </header>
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
        <section
          aria-label="XP por día"
          className="rounded-2xl border border-border/70 bg-card/90 p-5 shadow-flotante backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BarChart3Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <h2 className="font-heading text-base leading-snug font-medium">XP por día</h2>
              <p className="text-sm text-muted-foreground">Actividad de los últimos 30 días</p>
            </div>
          </div>
          <div className="mt-4">
            <GraficaXp datos={xpPorDia} />
          </div>
        </section>
      </Revelar>

      <ListaLogros logros={estadisticas.logros} />
    </div>
  )
}
