import type { ReactNode } from 'react'
import { cn } from 'cn'

interface PropsAnilloProgreso {
  valor: number
  tamano?: number
  grosor?: number
  etiqueta?: string
  children?: ReactNode
  className?: string
}

export function AnilloProgreso({
  valor,
  tamano = 120,
  grosor = 10,
  etiqueta,
  children,
  className,
}: PropsAnilloProgreso) {
  const seguro = Math.min(100, Math.max(0, valor))
  const centro = tamano / 2
  const radio = (tamano - grosor) / 2
  const circunferencia = 2 * Math.PI * radio
  const desplazamiento = circunferencia * (1 - seguro / 100)
  const tamanoValor = Math.min(30, Math.max(13, Math.round(tamano * 0.27)))
  const tamanoEtiqueta = Math.min(13, Math.max(9, Math.round(tamano * 0.11)))
  const mostrarEtiqueta = Boolean(etiqueta) && tamano >= 92

  return (
    <div
      data-slot="anillo-progreso"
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
        className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 overflow-hidden px-1 text-center"
      >
        {children ?? (
          <span
            className="font-display leading-none font-semibold tracking-tight"
            style={{ fontSize: tamanoValor }}
          >
            {Math.round(seguro)}%
          </span>
        )}
        {mostrarEtiqueta ? (
          <span
            className="max-w-full truncate text-muted-foreground"
            style={{ fontSize: tamanoEtiqueta }}
          >
            {etiqueta}
          </span>
        ) : null}
      </div>
    </div>
  )
}
