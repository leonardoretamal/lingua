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
      className={cn('flex flex-col items-center justify-center gap-3 py-10 text-center', className)}
    >
      <TriangleAlertIcon className="size-6 text-destructive" aria-hidden="true" />
      <p className="text-sm font-medium">{titulo}</p>
      <p className="max-w-xs text-sm text-muted-foreground">{descripcion}</p>
      {onReintentar ? (
        <Button variant="outline" size="sm" onClick={onReintentar}>
          {textoReintentar}
        </Button>
      ) : null}
    </div>
  )
}
