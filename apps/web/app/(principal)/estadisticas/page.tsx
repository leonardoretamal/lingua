import { Card } from '@lingua/ui/components/card'
import { Revelar } from '@lingua/ui/components/revelar'
import { EncabezadoSeccion } from '@lingua/ui/components/encabezado-seccion'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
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

  const totalXp = xpPorDia.reduce((total, dia) => total + dia.xp, 0)
  const hayActividad = xpPorDia.length > 0 && totalXp > 0

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Revelar>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-wide text-primary uppercase">
              Tu progreso
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Estadísticas
            </h1>
            <p className="text-sm text-muted-foreground">Tu progreso de los últimos 30 días.</p>
          </div>
          {puedeCompartir ? <BotonCompartir /> : null}
        </div>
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
        <Card className="flex flex-col gap-4 rounded-xl border-border p-5 shadow-sm ring-0">
          <EncabezadoSeccion
            kicker="Actividad"
            titulo="XP por día"
            descripcion="Actividad de los últimos 30 días."
          />
          {hayActividad ? (
            <GraficaXp datos={xpPorDia} />
          ) : (
            <EstadoVacio
              titulo="Aún no hay actividad"
              descripcion="Completa una lección para ver tu XP aquí."
              icono={<BarChart3Icon aria-hidden="true" />}
            />
          )}
        </Card>
      </Revelar>

      <ListaLogros logros={estadisticas.logros} />
    </div>
  )
}
