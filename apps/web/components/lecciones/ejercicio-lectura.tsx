'use client'

import type { PayloadLectura, ValorTest } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { cn } from '@lingua/ui/lib/utils'
import { BookTextIcon } from 'lucide-react'
import { useMemo, useState } from 'react'

import { barajar } from '@/lib/barajado'

interface PropsEjercicioLectura {
  payload: PayloadLectura
  valor: ValorTest | null
  bloqueado: boolean
  semilla: string
  onCambio: (valor: ValorTest) => void
}

const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F']

export function EjercicioLectura({
  payload,
  valor,
  bloqueado,
  semilla,
  onCambio,
}: PropsEjercicioLectura) {
  const [mostrarTraduccion, setMostrarTraduccion] = useState(false)
  const respuestas = new Map(
    (valor?.respuestas ?? []).map((respuesta) => [respuesta.preguntaId, respuesta.respuesta]),
  )
  const opcionesPorPregunta = useMemo(() => {
    const mapa = new Map<string, string[]>()

    for (const pregunta of payload.preguntas) {
      mapa.set(pregunta.id, barajar(pregunta.opciones, `${semilla}-${pregunta.id}`))
    }

    return mapa
  }, [payload.preguntas, semilla])

  function actualizar(preguntaId: string, opcion: string) {
    const copia = new Map(respuestas)
    copia.set(preguntaId, opcion)

    onCambio({
      tipo: 'test',
      respuestas: payload.preguntas.map((pregunta) => ({
        preguntaId: pregunta.id,
        respuesta: copia.get(pregunta.id) ?? '',
      })),
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-xl animate-entrada flex-col gap-5">
      <TarjetaSuperficie className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
            <BookTextIcon className="size-4 text-primary" aria-hidden="true" />
            {payload.titulo ?? 'Lee el texto'}
          </p>
          <BotonAudio texto={payload.texto} etiqueta="Escuchar el texto" />
        </div>
        <p className="font-sans text-base leading-relaxed whitespace-pre-line">{payload.texto}</p>
        {payload.traduccion ? (
          <div className="flex flex-col gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="self-start rounded-full"
              onClick={() => setMostrarTraduccion((actual) => !actual)}
            >
              {mostrarTraduccion ? 'Ocultar traducción' : 'Ver traducción'}
            </Button>
            {mostrarTraduccion ? (
              <p className="rounded-2xl border border-border/60 bg-muted/40 px-4 py-3 text-sm text-muted-foreground whitespace-pre-line">
                {payload.traduccion}
              </p>
            ) : null}
          </div>
        ) : null}
      </TarjetaSuperficie>
      {payload.preguntas.map((pregunta, indice) => (
        <div
          key={pregunta.id}
          className="flex flex-col gap-3 rounded-3xl border border-border/60 bg-card/80 p-4 shadow-flotante sm:p-5"
        >
          <p className="text-sm font-medium">
            <span className="mr-2 inline-flex size-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
              {indice + 1}
            </span>
            {pregunta.enunciado}
          </p>
          <div
            role="radiogroup"
            aria-label={`Opciones de la pregunta ${indice + 1}`}
            className="flex flex-col gap-2.5"
          >
            {(opcionesPorPregunta.get(pregunta.id) ?? pregunta.opciones).map((opcion, posicion) => {
              const seleccionada = respuestas.get(pregunta.id) === opcion

              return (
                <button
                  key={opcion}
                  type="button"
                  role="radio"
                  aria-checked={seleccionada}
                  disabled={bloqueado}
                  onClick={() => actualizar(pregunta.id, opcion)}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 enabled:hover:-translate-y-0.5 enabled:hover:shadow-flotante enabled:active:scale-[0.98]',
                    seleccionada
                      ? 'border-primary bg-primary/10 text-foreground shadow-flotante ring-2 ring-primary/25'
                      : 'border-border bg-card enabled:hover:border-primary/40',
                    bloqueado && 'opacity-60',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold',
                      seleccionada
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border/70 bg-muted/60 text-muted-foreground',
                    )}
                    aria-hidden="true"
                  >
                    {LETRAS[posicion] ?? posicion + 1}
                  </span>
                  <span className="min-w-0 flex-1">{opcion}</span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
