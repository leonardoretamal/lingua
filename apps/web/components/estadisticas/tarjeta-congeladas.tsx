import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { AnilloProgreso } from '@lingua/ui/components/anillo-progreso'
import { SnowflakeIcon } from 'lucide-react'

import { CONGELADAS_POR_MES } from '@/lib/progreso'

interface PropsTarjetaCongeladas {
  congeladas: number
}

export function TarjetaCongeladas({ congeladas }: PropsTarjetaCongeladas) {
  const porcentaje = Math.min(100, Math.max(0, (congeladas / CONGELADAS_POR_MES) * 100))

  return (
    <TarjetaSuperficie className="flex h-full flex-col gap-5">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-periwinkle/15 text-periwinkle">
          <SnowflakeIcon className="size-5" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="font-display text-lg leading-snug font-semibold tracking-tight">
            Rachas congeladas
          </h2>
          <p className="text-sm text-muted-foreground">
            Si te saltas un día, se activan solas para mantener tu racha
          </p>
        </div>
      </div>
      <div className="flex flex-1 items-center gap-4">
        <AnilloProgreso
          valor={porcentaje}
          tamano={92}
          grosor={8}
          etiqueta="disponibles"
          className="shrink-0"
        >
          <span className="font-display text-xl leading-none font-semibold tracking-tight">
            {congeladas}/{CONGELADAS_POR_MES}
          </span>
        </AnilloProgreso>
        <p className="text-sm text-muted-foreground">
          Se recargan cada mes para proteger tu constancia.
        </p>
      </div>
    </TarjetaSuperficie>
  )
}
