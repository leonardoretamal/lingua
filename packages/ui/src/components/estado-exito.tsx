import { Destello, Estrella } from '@lingua/ui/components/stickers'
import { cn } from 'cn'
import { PartyPopperIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface PropsEstadoExito {
  titulo: string
  descripcion?: string
  icono?: ReactNode
  className?: string
}

export function EstadoExito({ titulo, descripcion, icono, className }: PropsEstadoExito) {
  return (
    <div
      role="status"
      className={cn(
        'flex animate-celebrar flex-col items-center gap-3 px-6 py-8 text-center',
        className,
      )}
    >
      <span className="relative grid size-20 place-items-center rounded-3xl bg-success/15 text-success shadow-glow [&_svg]:size-8">
        {icono ?? <PartyPopperIcon aria-hidden="true" />}
        <Estrella className="absolute -top-1.5 -right-1.5 size-4 text-gold" />
        <Destello className="absolute -bottom-1 -left-1.5 size-4 text-periwinkle" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-display text-lg leading-tight font-semibold tracking-tight">{titulo}</p>
        {descripcion ? (
          <p className="max-w-xs text-sm text-balance text-muted-foreground">{descripcion}</p>
        ) : null}
      </div>
    </div>
  )
}
