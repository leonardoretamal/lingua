import { cn } from 'cn'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        'animate-shimmer rounded-lg bg-muted [background-image:linear-gradient(90deg,transparent,hsl(var(--foreground)/0.08),transparent)] [background-size:200%_100%]',
        className,
      )}
      {...props}
    />
  )
}

export { Skeleton }
