'use client'

import { Button } from '@lingua/ui/components/button'
import { cn } from '@lingua/ui/lib/utils'
import { DownloadIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { useSesionAudio } from '@/components/audio/sesion-audio'

interface PropsTuAudio {
  nombreArchivo: string
  className?: string
}

function formatearDuracion(segundos: number): string {
  const total = Math.max(0, Math.round(segundos))
  const minutos = Math.floor(total / 60)
  const resto = total % 60
  return `${minutos}:${String(resto).padStart(2, '0')}`
}

export function TuAudio({ nombreArchivo, className }: PropsTuAudio) {
  const sesion = useSesionAudio()
  const version = sesion?.version ?? 0
  const duracionSegundos = sesion?.duracionSegundos ?? 0
  const construirBlob = sesion?.construirBlob
  const blob = useMemo(
    () => (construirBlob && version > 0 ? construirBlob() : null),
    [construirBlob, version],
  )
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!blob) {
      setUrl(null)
      return
    }

    const siguiente = URL.createObjectURL(blob)
    setUrl(siguiente)

    return () => {
      URL.revokeObjectURL(siguiente)
    }
  }, [blob])

  if (!blob || !url) {
    return null
  }

  return (
    <section
      aria-label="Tu audio"
      className={cn(
        'flex w-full max-w-md flex-col gap-3 rounded-2xl border border-border bg-card p-4 text-left',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="font-display text-base leading-tight font-semibold tracking-tight">
            Tu audio
          </h2>
          <p className="text-xs text-muted-foreground">
            Escucha cómo sonó tu acento y descarga tu grabación antes de continuar. Es temporal: no
            se guarda en la nube y se borra al avanzar o salir.
          </p>
        </div>
        <span
          className="shrink-0 rounded-sm bg-muted px-2 py-1 text-xs font-medium text-muted-foreground tabular-nums"
          aria-label={`Duración de tu audio: ${formatearDuracion(duracionSegundos)}`}
        >
          {formatearDuracion(duracionSegundos)}
        </span>
      </div>
      <audio
        controls
        preload="metadata"
        src={url}
        className="w-full"
        aria-label="Tu grabación de voz en esta práctica"
      />
      <Button
        variant="outline"
        className="min-h-11 self-start rounded-full"
        nativeButton={false}
        render={<a href={url} download={nombreArchivo} />}
      >
        <DownloadIcon aria-hidden="true" />
        Descargar audio
      </Button>
    </section>
  )
}
