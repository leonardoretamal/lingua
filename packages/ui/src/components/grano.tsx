import { cn } from 'cn'

interface PropsGrano {
  className?: string
}

const RUIDO =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='grano'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23grano)'/%3E%3C/svg%3E"

export function Grano({ className }: PropsGrano) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 z-0 opacity-[0.05] mix-blend-overlay',
        className,
      )}
      style={{ backgroundImage: `url("${RUIDO}")` }}
    />
  )
}
