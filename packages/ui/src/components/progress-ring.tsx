import type { ReactNode } from 'react'
import { cn } from 'cn'

interface PropsProgressRing {
  valor: number
  tamano?: number
  grosor?: number
  etiqueta?: string
  children?: ReactNode
  className?: string
}

export function ProgressRing({
  valor,
  tamano = 120,
  grosor = 10,
  etiqueta,
  children,
  className,
}: PropsProgressRing) {
  const seguro = Math.min(100, Math.max(0, valor))
  const centro = tamano / 2
  const radio = (tamano - grosor) / 2
  const circunferencia = 2 * Math.PI * radio
  const desplazamiento = circunferencia * (1 - seguro / 100)

  return (
    <div
      data-slot="progress-ring"
      role="progressbar"
      aria-valuenow={Math.round(seguro)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={etiqueta ?? 'Progreso'}
      className={cn('relative inline-flex items-center justify-center', className)}
    >
      <svg
        width={tamano}
        height={tamano}
        viewBox={`0 0 ${tamano} ${tamano}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={centro}
          cy={centro}
          r={radio}
          fill="none"
          strokeWidth={grosor}
          className="stroke-muted"
        />
        <circle
          cx={centro}
          cy={centro}
          r={radio}
          fill="none"
          strokeWidth={grosor}
          strokeLinecap="round"
          strokeDasharray={circunferencia}
          strokeDashoffset={desplazamiento}
          className="stroke-primary transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div
        aria-hidden="true"
        className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 text-center"
      >
        {children ?? (
          <span className="font-display text-2xl leading-none font-semibold tracking-tight">
            {Math.round(seguro)}%
          </span>
        )}
        {etiqueta ? <span className="text-xs text-muted-foreground">{etiqueta}</span> : null}
      </div>
    </div>
  )
}
