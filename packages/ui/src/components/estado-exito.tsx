'use client'

import { cn } from 'cn'
import { PartyPopperIcon } from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'

interface PropsEstadoExito {
  titulo: string
  descripcion?: string
  icono?: ReactNode
  className?: string
}

export function EstadoExito({ titulo, descripcion, icono, className }: PropsEstadoExito) {
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={cn('flex flex-col items-center gap-1 py-6 text-center', className)}
    >
      <span className="text-success [&_svg]:size-6">
        {icono ?? <PartyPopperIcon aria-hidden="true" />}
      </span>
      <p className="text-sm font-medium">{titulo}</p>
      {descripcion ? <p className="text-sm text-muted-foreground">{descripcion}</p> : null}
    </motion.div>
  )
}
