'use client'

import type { PayloadTestMixto, ValorTest } from '@lingua/types'
import { Input } from '@lingua/ui/components/input'
import { cn } from '@lingua/ui/lib/utils'
import { useMemo } from 'react'

import { barajar } from '@/lib/barajado'

interface PropsEjercicioTestMixto {
  payload: PayloadTestMixto
  valor: ValorTest | null
  bloqueado: boolean
  semilla: string
  onCambio: (valor: ValorTest) => void
}

const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F']

export function EjercicioTestMixto({
  payload,
  valor,
  bloqueado,
  semilla,
  onCambio,
}: PropsEjercicioTestMixto) {
  const respuestas = new Map(
    (valor?.respuestas ?? []).map((respuesta) => [respuesta.preguntaId, respuesta.respuesta]),
  )
  const opcionesPorPregunta = useMemo(() => {
    const mapa = new Map<string, string[]>()

    for (const pregunta of payload.preguntas) {
      if (pregunta.opciones) {
        mapa.set(pregunta.id, barajar(pregunta.opciones, `${semilla}-${pregunta.id}`))
      }
    }

    return mapa
  }, [payload.preguntas, semilla])
  const respondidas = payload.preguntas.filter(
    (pregunta) => (respuestas.get(pregunta.id) ?? '').trim().length > 0,
  ).length

  function actualizar(preguntaId: string, respuesta: string) {
    const copia = new Map(respuestas)
    copia.set(preguntaId, respuesta)

    onCambio({
      tipo: 'test',
      respuestas: payload.preguntas.map((pregunta) => ({
        preguntaId: pregunta.id,
        respuesta: copia.get(pregunta.id) ?? '',
      })),
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-lg animate-entrada flex-col gap-6">
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="text-sm text-muted-foreground">
          {payload.instrucciones ?? 'Responde todas las preguntas del test'}
        </p>
        <p className="text-xs font-medium text-periwinkle">
          Respondidas {respondidas} de {payload.preguntas.length}
        </p>
      </div>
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
          {pregunta.tipo === 'elegir' ? (
            <div
              role="radiogroup"
              aria-label={`Opciones de la pregunta ${indice + 1}`}
              className="flex flex-col gap-2.5"
            >
              {(opcionesPorPregunta.get(pregunta.id) ?? pregunta.opciones ?? []).map(
                (opcion, posicion) => {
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
                },
              )}
            </div>
          ) : (
            <Input
              value={respuestas.get(pregunta.id) ?? ''}
              disabled={bloqueado}
              placeholder="Escribe tu respuesta"
              aria-label={`Respuesta de la pregunta ${indice + 1}`}
              onChange={(evento) => actualizar(pregunta.id, evento.target.value)}
              className="h-12 rounded-2xl border-border/60 px-4"
            />
          )}
        </div>
      ))}
    </div>
  )
}
