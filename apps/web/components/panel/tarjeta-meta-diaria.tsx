import { XP_POR_MINUTO_META } from '@lingua/config'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { EstadoExito } from '@lingua/ui/components/estado-exito'
import { TargetIcon } from 'lucide-react'

import { obtenerUsuarioXp, obtenerXpDeHoy } from '@/lib/panel'

import { BarraProgreso } from './barra-progreso'

interface PropsTarjetaMetaDiaria {
  usuarioId: string
}

export async function TarjetaMetaDiaria({ usuarioId }: PropsTarjetaMetaDiaria) {
  const [{ metaDiariaMinutos }, xpHoy] = await Promise.all([
    obtenerUsuarioXp(usuarioId),
    obtenerXpDeHoy(usuarioId),
  ])

  const metaXp = metaDiariaMinutos * XP_POR_MINUTO_META
  const progreso = metaXp > 0 ? xpHoy / metaXp : 0

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TargetIcon className="size-4 text-chart-2" aria-hidden="true" />
          Meta diaria
        </CardTitle>
        <CardDescription>Tu objetivo de hoy</CardDescription>
      </CardHeader>
      <CardContent>
        {progreso >= 1 ? (
          <EstadoExito titulo="¡Meta diaria cumplida!" descripcion="Buen trabajo hoy. Sigue así." />
        ) : (
          <div className="flex flex-col gap-3 py-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-3xl font-semibold">{xpHoy} XP</span>
              <span className="text-sm text-muted-foreground">de {metaXp} XP</span>
            </div>
            <BarraProgreso progreso={progreso} />
            <p className="text-sm text-muted-foreground">
              Meta: {metaDiariaMinutos} minutos al día
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
