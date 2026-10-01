import { SnowflakeIcon } from 'lucide-react'

import { CONGELADAS_POR_MES } from '@/lib/progreso'

interface PropsTarjetaCongeladas {
  congeladas: number
}

export function TarjetaCongeladas({ congeladas }: PropsTarjetaCongeladas) {
  return (
    <section className="flex h-full flex-col gap-4 rounded-2xl border border-border/70 bg-card/90 p-5 shadow-flotante backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <SnowflakeIcon className="size-5" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="font-heading text-base leading-snug font-medium">Rachas congeladas</h2>
          <p className="text-sm text-muted-foreground">
            Si te saltas un día, se activan solas para mantener tu racha
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-2xl font-semibold tracking-tight">
          {congeladas} de {CONGELADAS_POR_MES}
        </p>
        <p className="text-xs text-muted-foreground">Se recargan cada mes</p>
      </div>
    </section>
  )
}
