import type { ReactNode } from 'react'
import { cn } from 'cn'

interface PropsEncabezadoSeccion {
  kicker?: string
  titulo: string
  descripcion?: string
  accion?: ReactNode
  id?: string
  className?: string
}

export function EncabezadoSeccion({
  kicker,
  titulo,
  descripcion,
  accion,
  id,
  className,
}: PropsEncabezadoSeccion) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="flex flex-col gap-1.5">
        {kicker ? (
          <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
            {kicker}
          </span>
        ) : null}
        <h2
          id={id}
          className="font-display text-2xl leading-tight font-semibold tracking-tight text-foreground sm:text-3xl"
        >
          {titulo}
        </h2>
        {descripcion ? (
          <p className="max-w-2xl text-sm text-balance text-muted-foreground">{descripcion}</p>
        ) : null}
      </div>
      {accion ? <div className="shrink-0">{accion}</div> : null}
    </div>
  )
}
