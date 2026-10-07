import { Skeleton } from '@lingua/ui/components/skeleton'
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
      className={cn(
        'flex flex-col items-center justify-center gap-4 px-6 py-12 text-center',
        className,
      )}
    >
      <div className="flex w-full max-w-xs flex-col gap-2.5" aria-hidden="true">
        <Skeleton className="mx-auto h-3.5 w-3/4 rounded-full" />
        <Skeleton className="mx-auto h-3.5 w-1/2 rounded-full" />
      </div>
      <div className="flex items-center gap-2">
        <Loader2Icon className="size-4 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm font-medium">{titulo}</p>
      </div>
      {descripcion ? <p className="text-sm text-muted-foreground">{descripcion}</p> : null}
    </div>
  )
}
