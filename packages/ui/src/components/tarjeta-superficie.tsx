import type { ComponentProps, ReactNode } from 'react'
import { cn } from 'cn'

interface PropsTarjetaSuperficie extends ComponentProps<'div'> {
  children?: ReactNode
}

export function TarjetaSuperficie({ className, children, ...props }: PropsTarjetaSuperficie) {
  return (
    <div
      data-slot="tarjeta-superficie"
      className={cn(
        'relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-flotante',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
