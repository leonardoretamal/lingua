'use client'

import { cn } from '@lingua/ui/lib/utils'
import { motion } from 'motion/react'

interface PropsBarraProgreso {
  progreso: number
  className?: string
}

export function BarraProgreso({ progreso, className }: PropsBarraProgreso) {
  const porcentaje = Math.min(Math.max(progreso, 0), 1) * 100

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(porcentaje)}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', className)}
    >
      <motion.div
        className="h-full rounded-full bg-linear-to-r from-primary to-primary/70"
        initial={{ width: 0 }}
        animate={{ width: `${porcentaje}%` }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
    </div>
  )
}
