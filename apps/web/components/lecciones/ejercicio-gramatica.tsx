'use client'

import type { PayloadGramatica, ValorTest } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Card, CardContent } from '@lingua/ui/components/card'
import { cn } from '@lingua/ui/lib/utils'
import { InfoIcon } from 'lucide-react'
import { useMemo } from 'react'

import { barajar } from '@/lib/barajado'

interface PropsEjercicioGramatica {
  payload: PayloadGramatica
  valor: ValorTest | null
  bloqueado: boolean
  semilla: string
  onCambio: (valor: ValorTest) => void
}

export function EjercicioGramatica({
  payload,
  valor,
  bloqueado,
  semilla,
  onCambio,
}: PropsEjercicioGramatica) {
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
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      <Card className="rounded-2xl shadow-flotante">
        <CardContent className="flex flex-col gap-4 pt-6">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Gramática
            </p>
            <p className="text-lg font-semibold">{payload.reglaNombre}</p>
            <p className="text-sm text-muted-foreground">{payload.reglaFormula}</p>
          </div>
          <p className="text-sm leading-relaxed">{payload.ensenanza.explicacion}</p>
          <div className="flex flex-col gap-2">
            {payload.ensenanza.ejemplos.map((ejemplo) => (
              <div
                key={`${ejemplo.coreano}-${ejemplo.romanizacion}`}
                className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2 transition-colors duration-200"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="font-medium">{ejemplo.coreano}</span>
                  <span className="text-xs text-muted-foreground">{ejemplo.romanizacion}</span>
                  <span className="text-sm">{ejemplo.traduccion}</span>
                </div>
                <BotonAudio texto={ejemplo.coreano} etiqueta="Escuchar el ejemplo" />
              </div>
            ))}
          </div>
          {payload.ensenanza.nota ? (
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/60 px-4 py-3">
              <InfoIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <p className="text-sm text-foreground">{payload.ensenanza.nota}</p>
            </div>
          ) : null}
        </CardContent>
      </Card>
      {payload.preguntas.map((pregunta, indice) => (
        <div
          key={pregunta.id}
          className="flex flex-col gap-3 rounded-2xl border p-4 transition-colors duration-200"
        >
          <p className="text-sm font-medium">
            {indice + 1}. {pregunta.enunciado}
          </p>
          <div
            role="radiogroup"
            aria-label={`Opciones de la pregunta ${indice + 1}`}
            className="flex flex-col gap-2"
          >
            {(opcionesPorPregunta.get(pregunta.id) ?? pregunta.opciones).map((opcion) => {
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
                    'rounded-xl border px-4 py-2 text-left text-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 enabled:hover:-translate-y-0.5 enabled:hover:shadow-flotante enabled:active:scale-[0.98]',
                    seleccionada
                      ? 'border-primary bg-primary/10 text-foreground ring-2 ring-primary/30'
                      : 'border-border enabled:hover:bg-secondary/60',
                    bloqueado && 'opacity-60',
                  )}
                >
                  {opcion}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
