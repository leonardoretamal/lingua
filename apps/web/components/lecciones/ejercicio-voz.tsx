'use client'

import type { PayloadPronunciar, ValorVoz } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { cn } from '@lingua/ui/lib/utils'
import { LoaderCircleIcon, MicIcon, SquareIcon } from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'

import { useTranscripcion } from '@/hooks/use-transcripcion'
import { elegirMejorTranscripcion } from '@/lib/voz/comparacion'

interface PropsEjercicioVoz {
  modo: 'pronunciar' | 'dictado'
  payload: PayloadPronunciar
  valor: ValorVoz | null
  bloqueado: boolean
  onCambio: (valor: ValorVoz) => void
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
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-6 text-center">
      <p className="text-sm text-muted-foreground">
        {modo === 'pronunciar'
          ? 'Escucha y pronuncia la frase'
          : 'Escucha y repite la frase sin mirar el texto'}
      </p>
      {mostrarTexto ? (
        <div className="flex flex-col items-center gap-1">
          <p className="text-3xl font-semibold tracking-tight">{payload.coreano}</p>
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
        className="size-14"
        autoReproducir={!mostrarTexto}
      />
      <Button
        type="button"
        variant={grabando ? 'destructive' : 'default'}
        size="lg"
        disabled={bloqueado || transcribiendo}
        onClick={() => void alternarGrabacion()}
        className="rounded-xl"
      >
        {transcribiendo ? (
          <LoaderCircleIcon className="animate-spin" />
        ) : grabando ? (
          <SquareIcon />
        ) : (
          <MicIcon />
        )}
        {transcribiendo ? 'Transcribiendo...' : grabando ? 'Detener' : 'Grabar'}
      </Button>
      {valor ? (
        <p
          className={cn(
            'rounded-xl border bg-secondary/40 px-3 py-2 text-sm transition-colors duration-200',
            bloqueado ? 'text-muted-foreground' : 'text-foreground',
          )}
        >
          Escuchamos: {valor.transcripcion}
        </p>
      ) : null}
    </div>
  )
}
