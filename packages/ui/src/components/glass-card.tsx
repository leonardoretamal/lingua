import type { ComponentProps, ReactNode } from 'react'
import { cn } from 'cn'

interface PropsGlassCard extends ComponentProps<'div'> {
  children?: ReactNode
}

export function GlassCard({ className, children, ...props }: PropsGlassCard) {
  return (
    <div
      data-slot="glass-card"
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
