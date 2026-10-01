'use client'

import type { PayloadOpcionMultiple, ValorOpcion } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { cn } from '@lingua/ui/lib/utils'
import { useMemo } from 'react'

import { barajar } from '@/lib/barajado'

interface PropsEjercicioOpcionMultiple {
  modo: 'escuchar' | 'leer'
  payload: PayloadOpcionMultiple
  valor: ValorOpcion | null
  bloqueado: boolean
  semilla: string
  onCambio: (valor: ValorOpcion) => void
}

export function EjercicioOpcionMultiple({
  modo,
  payload,
  valor,
  bloqueado,
  semilla,
  onCambio,
}: PropsEjercicioOpcionMultiple) {
  const inverso = payload.direccion === 'es-ko'
  const opciones = useMemo(
    () =>
      barajar(
        payload.opciones.map((texto, indiceOriginal) => ({ texto, indiceOriginal })),
        `${semilla}-opciones`,
      ),
    [payload.opciones, semilla],
  )

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        {inverso ? (
          <>
            <p className="text-sm text-muted-foreground">Elige la opción en coreano</p>
            <p className="text-3xl font-semibold tracking-tight">{payload.espanol}</p>
          </>
        ) : modo === 'escuchar' ? (
          <>
            <p className="text-sm text-muted-foreground">Escucha y elige la transcripción</p>
            <BotonAudio
              texto={payload.coreano}
              etiqueta="Reproducir frase en coreano"
              className="size-14"
            />
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">Elige la traducción correcta</p>
            <p className="text-3xl font-semibold tracking-tight">{payload.coreano}</p>
            {payload.romanizacion ? (
              <p className="text-sm text-muted-foreground">{payload.romanizacion}</p>
            ) : null}
          </>
        )}
      </div>
      <div role="radiogroup" aria-label="Opciones de respuesta" className="flex flex-col gap-2">
        {opciones.map((opcion) => {
          const seleccionada = valor?.indice === opcion.indiceOriginal

          return (
            <button
              key={`${opcion.indiceOriginal}-${opcion.texto}`}
              type="button"
              role="radio"
              aria-checked={seleccionada}
              disabled={bloqueado}
              onClick={() => onCambio({ tipo: 'opcion', indice: opcion.indiceOriginal })}
              className={cn(
                'rounded-xl border px-4 py-3 text-left text-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 enabled:hover:-translate-y-0.5 enabled:hover:shadow-flotante enabled:active:scale-[0.98]',
                seleccionada
                  ? 'border-primary bg-primary/10 text-foreground ring-2 ring-primary/30'
                  : 'border-border enabled:hover:bg-secondary/60',
                bloqueado && 'opacity-60',
              )}
            >
              {opcion.texto}
            </button>
          )
        })}
      </div>
    </div>
  )
}
