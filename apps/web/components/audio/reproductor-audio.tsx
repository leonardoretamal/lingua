'use client'

import { Button } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { EtiquetaMotorVoz } from '@lingua/ui/components/etiqueta-motor-voz'
import { cn } from '@lingua/ui/lib/utils'
import { HeadphonesIcon, PauseIcon, PlayIcon, SkipBackIcon, SkipForwardIcon } from 'lucide-react'
import { useRef } from 'react'

import { PAUSAS_AUDIO, useLectorAudio } from '@/hooks/use-lector-audio'
import type { FraseAudio } from '@/lib/audio-frases'

interface PropsReproductorAudio {
  titulo: string
  leccionSlug: string
  frases: FraseAudio[]
}

export function ReproductorAudio({ titulo, leccionSlug, frases }: PropsReproductorAudio) {
  const lector = useLectorAudio({ titulo, frases })
  const eventoEnviado = useRef(false)
  const frase = frases[lector.indice]

  function alternar() {
    if (!lector.reproduciendo && !eventoEnviado.current) {
      eventoEnviado.current = true
      const cuerpo = new Blob(
        [JSON.stringify({ nombre: 'audio_iniciado', propiedades: { leccionSlug } })],
        { type: 'application/json' },
      )
      navigator.sendBeacon('/api/analytics', cuerpo)
    }

    lector.alternar()
  }

  if (!frase) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HeadphonesIcon className="size-4 text-chart-2" aria-hidden="true" />
            Sin frases
          </CardTitle>
          <CardDescription>Esta lección todavía no tiene frases para escuchar.</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HeadphonesIcon className="size-4 text-chart-2" aria-hidden="true" />
          {titulo}
        </CardTitle>
        <CardDescription>
          Frase {lector.indice + 1} de {lector.total} en bucle
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-lg bg-muted px-4 py-8 text-center">
          <p className="text-2xl font-semibold">{frase.coreano}</p>
          {frase.romanizacion ? (
            <p className="text-sm text-muted-foreground">{frase.romanizacion}</p>
          ) : null}
          {frase.traduccion ? (
            <p className="text-sm text-muted-foreground">{frase.traduccion}</p>
          ) : null}
        </div>
        <div className="flex items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Frase anterior"
            onClick={lector.anterior}
          >
            <SkipBackIcon />
          </Button>
          <Button
            type="button"
            size="icon"
            aria-label={lector.reproduciendo ? 'Pausar' : 'Reproducir'}
            onClick={alternar}
          >
            {lector.reproduciendo ? <PauseIcon /> : <PlayIcon />}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Frase siguiente"
            onClick={lector.siguiente}
          >
            <SkipForwardIcon />
          </Button>
        </div>
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs text-muted-foreground">Pausa entre frases</span>
          <div className="flex flex-wrap justify-center gap-2">
            {PAUSAS_AUDIO.map((opcion) => (
              <Button
                key={opcion}
                type="button"
                variant={lector.pausa === opcion ? 'default' : 'outline'}
                size="sm"
                aria-pressed={lector.pausa === opcion}
                onClick={() => lector.setPausa(opcion)}
              >
                {opcion} s
              </Button>
            ))}
          </div>
          <div className={cn('flex items-center gap-2', lector.cargando && 'opacity-70')}>
            {lector.cargando ? (
              <span className="text-xs text-muted-foreground">Preparando audio...</span>
            ) : (
              <EtiquetaMotorVoz motor={lector.motor} />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
