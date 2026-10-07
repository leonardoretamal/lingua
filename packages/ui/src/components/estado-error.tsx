'use client'

import { Button } from '@lingua/ui/components/button'
import { cn } from 'cn'
import { TriangleAlertIcon } from 'lucide-react'

interface PropsEstadoError {
  titulo?: string
  descripcion?: string
  textoReintentar?: string
  onReintentar?: () => void
  className?: string
}

export function EstadoError({
  titulo = 'Algo salió mal',
  descripcion = 'Ocurrió un error inesperado. Intenta de nuevo.',
  textoReintentar = 'Reintentar',
  onReintentar,
  className,
}: PropsEstadoError) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-4 px-6 py-12 text-center',
        className,
      )}
    >
      <span className="grid size-20 place-items-center rounded-3xl bg-destructive/10 text-destructive shadow-flotante [&_svg]:size-8">
        <TriangleAlertIcon aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-1.5">
        <p className="font-display text-lg leading-tight font-semibold tracking-tight">{titulo}</p>
        <p className="max-w-xs text-sm text-balance text-muted-foreground">{descripcion}</p>
      </div>
      {onReintentar ? (
        <Button variant="outline" size="sm" onClick={onReintentar}>
          {textoReintentar}
        </Button>
      ) : null}
    </div>
  )
}
