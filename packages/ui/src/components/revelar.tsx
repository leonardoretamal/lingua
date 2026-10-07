'use client'

import { cn } from 'cn'
import type { ReactNode } from 'react'

interface PropsRevelar {
  children: ReactNode
  className?: string
  retraso?: number
  /**
   * Reservado por compatibilidad con la API previa. La distancia de entrada la
   * fija el keyframe `entrada` del sistema de diseño.
   */
  desplazamiento?: number
}

export function Revelar({ children, className, retraso = 0, desplazamiento = 16 }: PropsRevelar) {
  return (
    <div
      data-slot="revelar"
      data-desplazamiento={desplazamiento}
      className={cn('animate-entrada', className)}
      style={retraso ? { animationDelay: `${retraso}s` } : undefined}
    >
      {children}
    </div>
  )
}
