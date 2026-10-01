'use client'

import { Badge } from '@lingua/ui/components/badge'
import { cn } from '@lingua/ui/lib/utils'

interface PropsEtiquetaMotorVoz {
  className?: string
}

export function EtiquetaMotorVoz({ className }: PropsEtiquetaMotorVoz) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
        className,
      )}
    >
      Voz del navegador
    </Badge>
  )
}
