'use client'

import { cn } from 'cn'
import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

interface PropsRevelar {
  children: ReactNode
  className?: string
  retraso?: number
  desplazamiento?: number
}

export function Revelar({ children, className, retraso = 0, desplazamiento = 16 }: PropsRevelar) {
  const menosMovimiento = useReducedMotion()

  return (
    <motion.div
      className={cn(className)}
      initial={{ opacity: 0, y: menosMovimiento ? 0 : desplazamiento }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: 'easeOut', delay: retraso }}
    >
      {children}
    </motion.div>
  )
}
