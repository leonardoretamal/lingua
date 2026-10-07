import { CircleCheckIcon } from 'lucide-react'
import { cn } from 'cn'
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
      className={cn('flex flex-col items-center gap-3 px-6 py-8 text-center', className)}
    >
      <span className="grid size-14 place-items-center rounded-xl bg-success/10 text-success [&_svg]:size-7">
        {icono ?? <CircleCheckIcon aria-hidden="true" />}
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-lg leading-tight font-semibold tracking-tight">{titulo}</p>
        {descripcion ? (
          <p className="max-w-sm text-sm text-balance text-muted-foreground">{descripcion}</p>
        ) : null}
      </div>
    </div>
  )
}
