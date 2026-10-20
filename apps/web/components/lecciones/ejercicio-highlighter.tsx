'use client'

import type { PayloadHighlighter, ValorHighlighter } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { cn } from '@lingua/ui/lib/utils'
import { HighlighterIcon } from 'lucide-react'
import { useMemo, useState } from 'react'

interface PropsEjercicioHighlighter {
  payload: PayloadHighlighter
  valor: ValorHighlighter | null
  bloqueado: boolean
  onCambio: (valor: ValorHighlighter) => void
  /** Se acepta por paridad con los demás ejercicios; este tipo no baraja nada. */
  semilla?: string
}

interface SegmentoTexto {
  texto: string
  fragmento?: string
}

function segmentarTexto(texto: string, fragmentos: string[]): SegmentoTexto[] {
  const ordenados = [...fragmentos].sort((primero, segundo) => segundo.length - primero.length)
  const segmentos: SegmentoTexto[] = []
  let pendiente = ''
  let indice = 0

  while (indice < texto.length) {
    const encontrado = ordenados.find(
      (fragmento) => fragmento.length > 0 && texto.startsWith(fragmento, indice),
    )

    if (encontrado) {
      if (pendiente.length > 0) {
        segmentos.push({ texto: pendiente })
        pendiente = ''
      }

      segmentos.push({ texto: encontrado, fragmento: encontrado })
      indice += encontrado.length
      continue
    }

    pendiente += texto.charAt(indice)
    indice += 1
  }

  if (pendiente.length > 0) {
    segmentos.push({ texto: pendiente })
  }

  return segmentos
}

export function EjercicioHighlighter({
  payload,
  valor,
  bloqueado,
  onCambio,
}: PropsEjercicioHighlighter) {
  const [mostrarTraduccion, setMostrarTraduccion] = useState(false)
  const seleccion = valor?.seleccion ?? []
  const elegidos = new Set(seleccion)
  const segmentos = useMemo(
    () => segmentarTexto(payload.texto, payload.fragmentos),
    [payload.texto, payload.fragmentos],
  )

  function alternar(fragmento: string) {
    const siguiente = new Set(elegidos)

    if (siguiente.has(fragmento)) {
      siguiente.delete(fragmento)
    } else {
      siguiente.add(fragmento)
    }

    onCambio({
      tipo: 'highlighter',
      seleccion: payload.fragmentos.filter((candidato) => siguiente.has(candidato)),
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-xl animate-entrada flex-col gap-5">
      <div className="flex flex-col gap-1 text-center">
        <p className="text-sm text-muted-foreground">Resalta las expresiones clave del texto</p>
        <p className="text-xs text-muted-foreground">
          {seleccion.length} de {payload.fragmentos.length} seleccionadas
        </p>
      </div>
      <TarjetaSuperficie className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
            <HighlighterIcon className="size-4 text-primary" aria-hidden="true" />
            Texto para resaltar
          </p>
          <BotonAudio texto={payload.texto} etiqueta="Escuchar el texto" />
        </div>
        <p lang="ko" className="font-sans text-lg leading-loose font-medium">
          {segmentos.map((segmento, indice) => {
            const fragmento = segmento.fragmento

            if (!fragmento) {
              return <span key={`texto-${indice}`}>{segmento.texto}</span>
            }

            const seleccionado = elegidos.has(fragmento)

            return (
              <button
                key={`${fragmento}-${indice}`}
                type="button"
                aria-pressed={seleccionado}
                disabled={bloqueado}
                onClick={() => alternar(fragmento)}
                className={cn(
                  'mx-0.5 rounded-md px-1 py-0.5 underline decoration-primary/40 decoration-2 underline-offset-4 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed',
                  seleccionado
                    ? 'bg-primary/15 text-foreground ring-1 ring-primary/40'
                    : 'bg-muted/60 text-foreground enabled:hover:bg-accent',
                  bloqueado && 'opacity-70',
                )}
              >
                {segmento.texto}
              </button>
            )
          })}
        </p>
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
            <p className="rounded-2xl border border-border/60 bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
              {payload.traduccion}
            </p>
          ) : null}
        </div>
      </TarjetaSuperficie>
    </div>
  )
}
