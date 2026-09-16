import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { BarChart3Icon } from 'lucide-react'

import { obtenerXpPorDia } from '@/lib/panel'

import { GraficaXp } from './grafica-xp'
import { SelectorRango } from './selector-rango'

interface PropsTarjetaGrafica {
  usuarioId: string
  dias: number
}

export async function TarjetaGrafica({ usuarioId, dias }: PropsTarjetaGrafica) {
  const datos = await obtenerXpPorDia(usuarioId, dias)
  const total = datos.reduce((suma, dia) => suma + dia.xp, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Actividad</CardTitle>
        <CardDescription>XP ganado por día</CardDescription>
        <CardAction>
          <SelectorRango />
        </CardAction>
      </CardHeader>
      <CardContent>
        {total > 0 ? (
          <GraficaXp datos={datos} />
        ) : (
          <EstadoVacio
            titulo="Sin actividad todavía"
            descripcion="Tu progreso diario aparecerá en esta gráfica."
            icono={<BarChart3Icon aria-hidden="true" />}
          />
        )}
      </CardContent>
    </Card>
  )
}
