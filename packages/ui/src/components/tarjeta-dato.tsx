import type { ReactNode } from 'react'
import { cn } from 'cn'

type TonoStat = 'primary' | 'gold' | 'periwinkle' | 'success'

const TONOS: Record<TonoStat, { icono: string; valor: string }> = {
  primary: { icono: 'bg-primary/12 text-primary', valor: 'text-foreground' },
  gold: { icono: 'bg-gold/20 text-gold-foreground dark:text-gold', valor: 'text-foreground' },
  periwinkle: { icono: 'bg-periwinkle/15 text-periwinkle', valor: 'text-foreground' },
  success: { icono: 'bg-success/15 text-success', valor: 'text-foreground' },
}

interface PropsTarjetaDato {
  icono?: ReactNode
  valor: ReactNode
  etiqueta: string
  tono?: TonoStat
  className?: string
}

export function TarjetaDato({
  icono,
  valor,
  etiqueta,
  tono = 'primary',
  className,
}: PropsTarjetaDato) {
  const tonoActual = TONOS[tono]

  return (
    <div
      data-slot="tarjeta-dato"
      className={cn(
        'flex min-w-0 items-center gap-3.5 rounded-2xl border border-border/60 bg-card p-4 shadow-flotante transition-shadow duration-300 hover:shadow-elevada',
        className,
      )}
    >
      {icono ? (
        <span
          aria-hidden="true"
          className={cn(
            'grid size-11 shrink-0 place-items-center rounded-2xl [&_svg]:size-5',
            tonoActual.icono,
          )}
        >
          {icono}
        </span>
      ) : null}
      <div className="flex min-w-0 flex-col gap-0.5">
        <span
          className={cn(
            'font-display text-xl leading-none font-semibold tracking-tight break-words sm:text-2xl',
            tonoActual.valor,
          )}
        >
          {valor}
        </span>
        <span className="truncate text-xs font-medium text-muted-foreground">{etiqueta}</span>
      </div>
    </div>
  )
}
