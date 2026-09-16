import { cn } from 'cn'
import { InboxIcon } from 'lucide-react'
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
      className={cn('flex flex-col items-center justify-center gap-2 py-8 text-center', className)}
    >
      <span className="text-muted-foreground [&_svg]:size-6">
        {icono ?? <InboxIcon aria-hidden="true" />}
      </span>
      <p className="text-sm font-medium">{titulo}</p>
      {descripcion ? <p className="max-w-xs text-sm text-muted-foreground">{descripcion}</p> : null}
      {accion}
    </div>
  )
}
