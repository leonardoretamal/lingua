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
        'relative overflow-hidden rounded-3xl border border-glass-border bg-glass/70 p-5 shadow-glass backdrop-blur-md',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
