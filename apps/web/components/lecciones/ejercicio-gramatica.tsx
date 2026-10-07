'use client'

import type { PayloadGramatica, ValorTest } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { cn } from '@lingua/ui/lib/utils'
import { InfoIcon, SparklesIcon } from 'lucide-react'
import { useMemo } from 'react'

import { barajar } from '@/lib/barajado'

interface PropsEjercicioGramatica {
  payload: PayloadGramatica
  valor: ValorTest | null
  bloqueado: boolean
  semilla: string
  onCambio: (valor: ValorTest) => void
}

const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F']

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
    <div className="mx-auto flex w-full max-w-xl animate-entrada flex-col gap-5">
      <TarjetaSuperficie className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Badge variant="periwinkle" className="self-start">
            <SparklesIcon className="size-3" aria-hidden="true" />
            Gramática
          </Badge>
          <p className="font-display text-xl leading-tight font-semibold tracking-tight">
            {payload.reglaNombre}
          </p>
          <p className="rounded-2xl border border-primary/20 bg-primary/5 px-3.5 py-2 font-mono text-sm text-foreground">
            {payload.reglaFormula}
          </p>
        </div>
        <p className="text-sm leading-relaxed">{payload.ensenanza.explicacion}</p>
        <div className="flex flex-col gap-2.5">
          {payload.ensenanza.ejemplos.map((ejemplo) => (
            <div
              key={`${ejemplo.coreano}-${ejemplo.romanizacion}`}
              className="flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card/80 px-3.5 py-2.5 shadow-flotante transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevada"
            >
              <div className="flex min-w-0 flex-col">
                <span className="font-sans font-medium">{ejemplo.coreano}</span>
                <span className="text-xs text-muted-foreground">{ejemplo.romanizacion}</span>
                <span className="text-sm">{ejemplo.traduccion}</span>
              </div>
              <BotonAudio texto={ejemplo.coreano} etiqueta="Escuchar el ejemplo" />
            </div>
          ))}
        </div>
        {payload.ensenanza.nota ? (
          <div className="flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3">
            <InfoIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm text-foreground">{payload.ensenanza.nota}</p>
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
