'use client'

import type { MotorVoz } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { cn } from '@lingua/ui/lib/utils'

interface PropsEtiquetaMotorVoz {
  motor: MotorVoz
  className?: string
}

const ETIQUETAS: Record<MotorVoz, string> = {
  gemini: 'Gemini',
  navegador: 'Voz del navegador',
}

export function EtiquetaMotorVoz({ motor, className }: PropsEtiquetaMotorVoz) {
  if (motor === 'gemini') {
    return (
      <span
        className={cn('inline-flex items-center gap-1.5 text-xs text-muted-foreground', className)}
      >
        <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
        {ETIQUETAS.gemini}
      </span>
    )
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
        className,
      )}
    >
      {ETIQUETAS.navegador}
    </Badge>
  )
}
