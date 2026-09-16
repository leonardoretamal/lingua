import { cn } from 'cn'
import { Loader2Icon } from 'lucide-react'

interface PropsEstadoCarga {
  titulo?: string
  descripcion?: string
  className?: string
}

export function EstadoCarga({ titulo = 'Cargando...', descripcion, className }: PropsEstadoCarga) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('flex flex-col items-center justify-center gap-2 py-10 text-center', className)}
    >
      <Loader2Icon className="size-6 animate-spin text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium">{titulo}</p>
      {descripcion ? <p className="text-sm text-muted-foreground">{descripcion}</p> : null}
    </div>
  )
}
