import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { BarChart3Icon } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ListaLogros } from '@/components/estadisticas/lista-logros'
import { TarjetasResumen } from '@/components/estadisticas/tarjetas-resumen'
import { GraficaXp } from '@/components/panel/grafica-xp'
import { TarjetaMetaDiaria } from '@/components/panel/tarjeta-meta-diaria'
import { obtenerXpPorDia } from '@/lib/panel'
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

  const [estadisticas, xpPorDia] = await Promise.all([
    obtenerEstadisticas(sesion.user.id),
    obtenerXpPorDia(sesion.user.id, 30),
  ])

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Estadísticas</h1>
        <p className="text-sm text-muted-foreground">Tu progreso de los últimos 30 días.</p>
      </div>
      <TarjetasResumen estadisticas={estadisticas} />
      <TarjetaMetaDiaria usuarioId={sesion.user.id} />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3Icon className="size-4 text-chart-3" aria-hidden="true" />
            XP por día
          </CardTitle>
          <CardDescription>Actividad de los últimos 30 días</CardDescription>
        </CardHeader>
        <CardContent>
          <GraficaXp datos={xpPorDia} />
        </CardContent>
      </Card>
      <ListaLogros logros={estadisticas.logros} />
    </div>
  )
}
