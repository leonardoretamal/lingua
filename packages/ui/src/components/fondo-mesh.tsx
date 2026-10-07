import { cn } from 'cn'

interface PropsFondoMesh {
  className?: string
}

export function FondoMesh({ className }: PropsFondoMesh) {
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 -z-10 overflow-hidden', className)}
    >
      <div className="absolute -top-24 -left-16 size-72 rounded-full bg-primary/20 blur-3xl" />
      <div className="absolute top-1/3 -right-20 size-80 rounded-full bg-periwinkle/20 blur-3xl" />
      <div className="absolute bottom-0 left-1/4 size-64 rounded-full bg-gold/20 blur-3xl" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,hsl(var(--primary)/0.12),transparent_55%),radial-gradient(circle_at_80%_10%,hsl(var(--periwinkle)/0.14),transparent_50%)]" />
    </div>
  )
}
