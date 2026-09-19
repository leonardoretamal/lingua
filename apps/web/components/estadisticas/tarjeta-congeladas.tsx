import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { SnowflakeIcon } from 'lucide-react'

import { CONGELADAS_POR_MES } from '@/lib/progreso'

interface PropsTarjetaCongeladas {
  congeladas: number
}

export function TarjetaCongeladas({ congeladas }: PropsTarjetaCongeladas) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <SnowflakeIcon className="size-4 text-chart-5" aria-hidden="true" />
          Rachas congeladas
        </CardTitle>
        <CardDescription>
          Si te saltas un día, se activan solas para mantener tu racha
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <p className="text-2xl font-semibold">
          {congeladas} de {CONGELADAS_POR_MES}
        </p>
        <p className="text-xs text-muted-foreground">Se recargan cada mes</p>
      </CardContent>
    </Card>
  )
}
