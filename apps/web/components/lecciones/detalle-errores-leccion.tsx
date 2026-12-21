import type { DetalleErrorLeccion } from '@/lib/detalle-errores'
import { CheckIcon, CircleXIcon, LightbulbIcon } from 'lucide-react'

interface PropsDetalleErroresLeccion {
  errores: DetalleErrorLeccion[]
}

export function DetalleErroresLeccion({ errores }: PropsDetalleErroresLeccion) {
  if (errores.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="detalle-errores-titulo"
      className="flex w-full max-w-md flex-col gap-3 rounded-xl border border-border/70 bg-muted/30 p-4 text-left sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive [&_svg]:size-5"
          aria-hidden="true"
        >
          <CircleXIcon />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2
            id="detalle-errores-titulo"
            className="font-display text-lg leading-tight font-semibold tracking-tight"
          >
            Ejercicios para repasar
          </h2>
          <p className="text-xs text-muted-foreground">
            {errores.length === 1
              ? 'Fallaste 1 ejercicio en esta lección.'
              : `Fallaste ${errores.length} ejercicios en esta lección.`}
          </p>
        </div>
      </div>
      <ul className="flex flex-col gap-3">
        {errores.map((error) => (
          <li
            key={error.ejercicioId}
            className="flex min-w-0 flex-col gap-2 rounded-lg border border-border/70 bg-card p-3"
          >
            <div className="flex items-start gap-2">
              <CircleXIcon className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
              <p className="min-w-0 flex-1 text-sm font-medium break-words">{error.enunciado}</p>
            </div>
            <dl className="flex flex-col gap-1.5 text-xs">
              <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:gap-2">
                <dt className="shrink-0 font-semibold text-destructive">Tu respuesta:</dt>
                <dd className="min-w-0 break-words text-foreground">{error.respuestaElegida}</dd>
              </div>
              <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:gap-2">
                <dt className="flex shrink-0 items-center gap-1 font-semibold text-foreground">
                  <CheckIcon className="size-3.5 shrink-0 text-success" aria-hidden="true" />
                  Respuesta correcta:
                </dt>
                <dd className="min-w-0 break-words text-foreground">{error.respuestaCorrecta}</dd>
              </div>
            </dl>
            {error.explicacion ? (
              <div className="flex items-start gap-2 rounded-md bg-muted/60 p-2 text-xs text-muted-foreground">
                <LightbulbIcon
                  className="mt-0.5 size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <p className="min-w-0 break-words">{error.explicacion}</p>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
