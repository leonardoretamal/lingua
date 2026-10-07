import { Mascota } from '@lingua/ui/components/mascota'
import { Destello } from '@lingua/ui/components/stickers'
import { cn } from 'cn'
import type { ReactNode } from 'react'

interface PropsEstadoVacio {
  titulo: string
  descripcion?: string
  icono?: ReactNode
  accion?: ReactNode
  className?: string
}

export function EstadoVacio({ titulo, descripcion, icono, accion, className }: PropsEstadoVacio) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-4 px-6 py-12 text-center',
        className,
      )}
    >
      <div className="relative">
        {icono ? (
          <span className="grid size-20 place-items-center rounded-3xl border border-border/60 bg-muted/60 text-muted-foreground shadow-flotante [&_svg]:size-7">
            {icono}
          </span>
        ) : (
          <Mascota tamano={96} expresion="normal" />
        )}
        <Destello className="absolute -top-1.5 -right-1.5 size-5 text-gold" />
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="font-display text-lg leading-tight font-semibold tracking-tight">{titulo}</p>
        {descripcion ? (
          <p className="max-w-xs text-sm text-balance text-muted-foreground">{descripcion}</p>
        ) : null}
      </div>
      {accion}
    </div>
  )
}
