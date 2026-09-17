'use client'

import type { PayloadOpcionMultiple, ValorOpcion } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { cn } from '@lingua/ui/lib/utils'

import { sintetizarAudio } from '@/lib/ia/cliente'

interface PropsEjercicioOpcionMultiple {
  modo: 'escuchar' | 'leer'
  payload: PayloadOpcionMultiple
  valor: ValorOpcion | null
  bloqueado: boolean
  onCambio: (valor: ValorOpcion) => void
}

export function EjercicioOpcionMultiple({
  modo,
  payload,
  valor,
  bloqueado,
  onCambio,
}: PropsEjercicioOpcionMultiple) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        {modo === 'escuchar' ? (
          <>
            <p className="text-sm text-muted-foreground">Escucha y elige la traducción</p>
            <BotonAudio
              texto={payload.coreano}
              urlAudio={payload.audioUrl}
              obtenerAudio={sintetizarAudio}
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
        {payload.opciones.map((opcion, indice) => {
          const seleccionada = valor?.indice === indice

          return (
            <button
              key={`${indice}-${opcion}`}
              type="button"
              role="radio"
              aria-checked={seleccionada}
              disabled={bloqueado}
              onClick={() => onCambio({ tipo: 'opcion', indice })}
              className={cn(
                'rounded-lg border px-4 py-3 text-left text-sm transition-colors',
                seleccionada
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-border hover:bg-secondary/60',
                bloqueado && 'opacity-60',
              )}
            >
              {opcion}
            </button>
          )
        })}
      </div>
    </div>
  )
}
