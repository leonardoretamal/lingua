'use client'

import type { PayloadLectura, ValorTest } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { Card, CardContent } from '@lingua/ui/components/card'
import { cn } from '@lingua/ui/lib/utils'
import { useMemo, useState } from 'react'

import { barajar } from '@/lib/barajado'

interface PropsEjercicioLectura {
  payload: PayloadLectura
  valor: ValorTest | null
  bloqueado: boolean
  semilla: string
  onCambio: (valor: ValorTest) => void
}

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
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      <Card className="rounded-2xl shadow-flotante">
        <CardContent className="flex flex-col gap-4 pt-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">{payload.titulo ?? 'Lee el texto'}</p>
            <BotonAudio texto={payload.texto} etiqueta="Escuchar el texto" />
          </div>
          <p className="whitespace-pre-line text-base leading-relaxed">{payload.texto}</p>
          {payload.traduccion ? (
            <div className="flex flex-col gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="self-start"
                onClick={() => setMostrarTraduccion((actual) => !actual)}
              >
                {mostrarTraduccion ? 'Ocultar traducción' : 'Ver traducción'}
              </Button>
              {mostrarTraduccion ? (
                <p className="whitespace-pre-line text-sm text-muted-foreground">
                  {payload.traduccion}
                </p>
              ) : null}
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
