'use client'

import type { PayloadPronunciar, ValorVoz } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { cn } from '@lingua/ui/lib/utils'
import { CheckIcon, LoaderCircleIcon, MicIcon, SquareIcon, TriangleAlertIcon } from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'

import { EtiquetaMotorTranscripcion } from '@/components/audio/etiqueta-motor-transcripcion'
import { PreparacionVoz, TranscripcionEnVivo } from '@/components/audio/transcripcion-en-vivo'
import { useTranscripcion } from '@/hooks/use-transcripcion'
import type { AnalisisPronunciacion } from '@/lib/voz/comparacion'
import { analizarPronunciacion, elegirMejorTranscripcion } from '@/lib/voz/comparacion'
import { esCargando, esGrabando, esProcesando, etiquetaGrabacion } from '@/lib/voz/estado-grabacion'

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
  const montadoRef = useRef(true)

  // Al reintentar el ejercicio el valor se limpia; también se descartan las
  // transcripciones acumuladas para empezar de cero.
  useEffect(() => {
    if (!valor) {
      transcripcionesRef.current = []
    }
  }, [valor])

  useEffect(() => {
    montadoRef.current = true

    return () => {
      montadoRef.current = false
    }
  }, [])

  const registrarTranscripcion = useCallback(
    (texto: string) => {
      if (!montadoRef.current) {
        return
      }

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

  const { estado, progreso, enVivo, motor, iniciar, detener } = useTranscripcion({
    onAutoDetener: alTranscribir,
  })
  const grabando = esGrabando(estado)
  const transcribiendo = esProcesando(estado)
  const cargando = esCargando(estado)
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
        <EtiquetaMotorTranscripcion motor={motor} cargando={cargando} progreso={progreso} />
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
        <div className="flex min-h-14 w-full flex-wrap items-center justify-center gap-2 sm:gap-3">
          {grabando ? (
            <p
              key="estado-grabacion"
              role="status"
              aria-live="polite"
              className="flex min-h-11 items-center gap-2 rounded-full border border-destructive/40 bg-destructive/10 px-3 text-sm font-medium text-foreground"
            >
              <span
                className="size-2.5 shrink-0 rounded-full bg-destructive motion-safe:animate-pulse motion-reduce:animate-none"
                aria-hidden="true"
              />
              {etiquetaGrabacion(estado)}
            </p>
          ) : null}
          <Button
            key="boton-grabacion"
            type="button"
            variant={grabando ? 'destructive' : 'default'}
            size="lg"
            disabled={bloqueado || transcribiendo || cargando}
            aria-busy={transcribiendo || cargando}
            onClick={() => void alternarGrabacion()}
            className="h-14 gap-3 rounded-full px-6 text-base sm:px-8"
          >
            {transcribiendo || cargando ? (
              <LoaderCircleIcon
                className="size-5 motion-safe:animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : grabando ? (
              <SquareIcon className="size-5" aria-hidden="true" />
            ) : (
              <MicIcon className="size-5" aria-hidden="true" />
            )}
            {grabando ? 'Detener' : etiquetaGrabacion(estado)}
          </Button>
        </div>
      </div>
      <PreparacionVoz estado={estado} progreso={progreso} />
      {(grabando || transcribiendo) && enVivo ? (
        <TranscripcionEnVivo
          texto={enVivo}
          etiqueta="Lo que estás diciendo"
          className="items-center text-center"
        />
      ) : null}
      {valor ? (
        <TranscripcionEnVivo
          texto={valor.transcripcion}
          etiqueta="Lo que dijiste"
          className="items-center text-center"
        />
      ) : null}
      {analisis && (valor || bloqueado) ? <DesglosePronunciacion analisis={analisis} /> : null}
    </div>
  )
}
