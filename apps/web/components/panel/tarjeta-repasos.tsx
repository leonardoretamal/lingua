import { Button } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { RepeatIcon } from 'lucide-react'
import Link from 'next/link'

import { contarRepasosPendientes } from '@/lib/panel'

interface PropsTarjetaRepasos {
  usuarioId: string
}

export async function TarjetaRepasos({ usuarioId }: PropsTarjetaRepasos) {
  const pendientes = await contarRepasosPendientes(usuarioId)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RepeatIcon className="size-4 text-chart-5" aria-hidden="true" />
          Repasos
        </CardTitle>
        <CardDescription>Tarjetas pendientes para hoy</CardDescription>
      </CardHeader>
      <CardContent>
        {pendientes > 0 ? (
          <div className="flex flex-col gap-3 py-2">
            <div className="flex items-end gap-2">
              <span className="text-3xl font-semibold">{pendientes}</span>
              <span className="pb-1 text-sm text-muted-foreground">
                {pendientes === 1 ? 'repaso' : 'repasos'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button nativeButton={false} render={<Link href="/repasos" />}>
                Repasar
              </Button>
            </div>
          </div>
        ) : (
          <EstadoVacio
            titulo="No tienes repasos pendientes"
            descripcion="Cuando practiques, aquí verás lo que toca repasar."
            icono={<RepeatIcon aria-hidden="true" />}
            className="py-4"
          />
        )}
      </CardContent>
    </Card>
  )
}
