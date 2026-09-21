'use client'

import type { PayloadPronunciar, ValorVoz } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { cn } from '@lingua/ui/lib/utils'
import { LoaderCircleIcon, MicIcon, SquareIcon } from 'lucide-react'
import { useCallback } from 'react'

import { useTranscripcion } from '@/hooks/use-transcripcion'
import { sintetizarAudio } from '@/lib/ia/cliente'

interface PropsEjercicioVoz {
  modo: 'pronunciar' | 'dictado'
  payload: PayloadPronunciar
  valor: ValorVoz | null
  bloqueado: boolean
  onCambio: (valor: ValorVoz) => void
}

export function EjercicioVoz({ modo, payload, valor, bloqueado, onCambio }: PropsEjercicioVoz) {
  const alTranscribir = useCallback(
    (texto: string | null) => {
      if (texto) {
        onCambio({ tipo: 'voz', transcripcion: texto })
      }
    },
    [onCambio],
  )

  const { estado, iniciar, detener } = useTranscripcion({ onAutoDetener: alTranscribir })
  const grabando = estado === 'grabando'
  const transcribiendo = estado === 'transcribiendo'
  const mostrarTexto = modo === 'pronunciar' || bloqueado

  async function alternarGrabacion() {
    if (grabando) {
      const transcripcion = await detener()

      if (transcripcion) {
        onCambio({ tipo: 'voz', transcripcion })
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
        urlAudio={payload.audioUrl}
        obtenerAudio={sintetizarAudio}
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
        <p className={cn('text-sm', bloqueado ? 'text-muted-foreground' : 'text-foreground')}>
          Escuchamos: {valor.transcripcion}
        </p>
      ) : null}
    </div>
  )
}
