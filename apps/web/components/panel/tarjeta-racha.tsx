import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { FlameIcon } from 'lucide-react'

import { obtenerUsuarioXp } from '@/lib/panel'

interface PropsTarjetaRacha {
  usuarioId: string
}

export async function TarjetaRacha({ usuarioId }: PropsTarjetaRacha) {
  const { racha } = await obtenerUsuarioXp(usuarioId)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FlameIcon className="size-4 text-chart-4" aria-hidden="true" />
          Racha
        </CardTitle>
        <CardDescription>Días seguidos practicando</CardDescription>
      </CardHeader>
      <CardContent>
        {racha > 0 ? (
          <div className="flex items-end gap-2 py-2">
            <span className="text-3xl font-semibold">{racha}</span>
            <span className="pb-1 text-sm text-muted-foreground">
              {racha === 1 ? 'día' : 'días'}
            </span>
          </div>
        ) : (
          <EstadoVacio
            titulo="Sin racha todavía"
            descripcion="Completa una lección para comenzar tu racha."
            icono={<FlameIcon aria-hidden="true" />}
            className="py-4"
          />
        )}
      </CardContent>
    </Card>
  )
}
