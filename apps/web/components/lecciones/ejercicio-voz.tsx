'use client'

import type { PayloadPronunciar, ValorVoz } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { cn } from '@lingua/ui/lib/utils'
import { CheckIcon, LoaderCircleIcon, MicIcon, SquareIcon, TriangleAlertIcon } from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'

import { useTranscripcion } from '@/hooks/use-transcripcion'
import type { AnalisisPronunciacion } from '@/lib/voz/comparacion'
import { analizarPronunciacion, elegirMejorTranscripcion } from '@/lib/voz/comparacion'

interface PropsEjercicioVoz {
  modo: 'pronunciar' | 'dictado'
  payload: PayloadPronunciar
  valor: ValorVoz | null
  bloqueado: boolean
  onCambio: (valor: ValorVoz) => void
}

// Feedback fonético por sonido: tras evaluar la pronunciación se muestra qué
// sílabas se acertaron y en qué se confundió quien practica, con el mismo
// criterio de sonidos confundibles que usa el puntaje.
function DesglosePronunciacion({ analisis }: { analisis: AnalisisPronunciacion }) {
  if (analisis.sonidos.length === 0) {
    return null
  }

  return (
    <div className="flex w-full flex-col gap-3 rounded-2xl border border-border bg-muted/50 p-4 text-left">
      <p className="text-sm font-medium">Desglose por sonido</p>
      <ul className="flex flex-col gap-2">
        {analisis.sonidos.map((sonido, posicion) => {
          const correcto = sonido.estado === 'correcto'

          return (
            <li
              key={`${sonido.objetivo}-${sonido.obtenido ?? 'vacio'}-${posicion}`}
              className="flex items-start gap-2.5"
            >
              <span
                className={cn(
                  'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full',
                  correcto ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning',
                )}
              >
                {correcto ? (
                  <CheckIcon className="size-3.5" />
                ) : (
                  <TriangleAlertIcon className="size-3.5" />
                )}
              </span>
              <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                <span className="font-sans text-sm font-medium">
                  {sonido.objetivo || sonido.obtenido}
                </span>
                {sonido.detalle ? (
                  <span className="text-xs text-muted-foreground">{sonido.detalle}</span>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function EjercicioVoz({ modo, payload, valor, bloqueado, onCambio }: PropsEjercicioVoz) {
  const transcripcionesRef = useRef<string[]>([])

  // Al reintentar el ejercicio el valor se limpia; también se descartan las
  // transcripciones acumuladas para empezar de cero.
  useEffect(() => {
    if (!valor) {
      transcripcionesRef.current = []
    }
  }, [valor])

  const registrarTranscripcion = useCallback(
    (texto: string) => {
      transcripcionesRef.current = [...transcripcionesRef.current, texto]
      const mejor = elegirMejorTranscripcion(payload.coreano, transcripcionesRef.current)
      onCambio({ tipo: 'voz', transcripcion: mejor })
    },
    [onCambio, payload.coreano],
  )

  const alTranscribir = useCallback(
    (texto: string | null) => {
      if (texto) {
        registrarTranscripcion(texto)
      }
    },
    [registrarTranscripcion],
  )

  const { estado, iniciar, detener } = useTranscripcion({ onAutoDetener: alTranscribir })
  const grabando = estado === 'grabando'
  const transcribiendo = estado === 'transcribiendo'
  const mostrarTexto = modo === 'pronunciar' || bloqueado
  const analisis =
    valor && valor.transcripcion.trim().length > 0
      ? analizarPronunciacion(payload.coreano, valor.transcripcion)
      : null

  async function alternarGrabacion() {
    if (grabando) {
      const transcripcion = await detener()

      if (transcripcion) {
        registrarTranscripcion(transcripcion)
      }

      return
    }

    await iniciar()
  }

  return (
    <div className="mx-auto flex w-full max-w-lg animate-entrada flex-col items-center gap-6 text-center">
      <div className="flex w-full flex-col items-center gap-4 rounded-3xl border border-border/60 bg-card/80 p-6 shadow-flotante">
        <p className="text-sm text-muted-foreground">
          {modo === 'pronunciar'
            ? 'Escucha y pronuncia la frase'
            : 'Escucha y repite la frase sin mirar el texto'}
        </p>
        {mostrarTexto ? (
          <div className="flex flex-col items-center gap-1">
            <p className="font-sans text-3xl leading-tight font-semibold tracking-tight">
              {payload.coreano}
            </p>
            <p className="text-sm text-muted-foreground">{payload.romanizacion}</p>
            <p className="text-base">{payload.traduccion}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <p className="text-base">Traducción: {payload.traduccion}</p>
            <p className="text-xs text-muted-foreground">
              La frase en coreano se muestra al comprobar
            </p>
          </div>
        )}
        <BotonAudio
          texto={payload.coreano}
          etiqueta="Reproducir la frase"
          className="size-16"
          autoReproducir={!mostrarTexto}
        />
        <Button
          type="button"
          variant={grabando ? 'destructive' : 'default'}
          size="lg"
          disabled={bloqueado || transcribiendo}
          onClick={() => void alternarGrabacion()}
          className={cn('h-14 gap-3 rounded-full px-8 text-base', grabando && 'animate-latido')}
        >
          {transcribiendo ? (
            <LoaderCircleIcon className="size-5 animate-spin" />
          ) : grabando ? (
            <SquareIcon className="size-5" />
          ) : (
            <MicIcon className="size-5" />
          )}
          {transcribiendo ? 'Transcribiendo...' : grabando ? 'Detener' : 'Grabar'}
        </Button>
      </div>
      {valor ? (
        <p
          className={cn(
            'rounded-full border border-periwinkle/25 bg-periwinkle/10 px-4 py-2 text-sm transition-colors duration-200',
            bloqueado ? 'text-muted-foreground' : 'text-foreground',
          )}
        >
          Escuchamos: {valor.transcripcion}
        </p>
      ) : null}
      {analisis && bloqueado ? <DesglosePronunciacion analisis={analisis} /> : null}
    </div>
  )
}
