import { InboxIcon } from 'lucide-react'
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
      <span className="grid size-14 place-items-center rounded-xl border border-border bg-muted text-muted-foreground [&_svg]:size-6">
        {icono ?? <InboxIcon aria-hidden="true" />}
      </span>
      <div className="flex flex-col gap-1.5">
        <p className="text-lg leading-tight font-semibold tracking-tight">{titulo}</p>
        {descripcion ? (
          <p className="max-w-sm text-sm text-balance text-muted-foreground">{descripcion}</p>
        ) : null}
      </div>
      {accion}
    </div>
  )
}
