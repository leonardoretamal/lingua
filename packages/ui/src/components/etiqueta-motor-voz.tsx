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
      className={cn('border-warning/40 bg-warning/10 text-warning', className)}
    >
      Voz del navegador
    </Badge>
  )
}
