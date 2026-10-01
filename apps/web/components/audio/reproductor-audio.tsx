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
      <Card className="rounded-2xl border border-border/70 bg-card/90 shadow-flotante ring-0 backdrop-blur-sm">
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
    <Card className="rounded-2xl border border-border/70 bg-card/90 shadow-flotante ring-0 backdrop-blur-sm">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center gap-2">
          <HeadphonesIcon className="size-4 text-chart-2" aria-hidden="true" />
          {titulo}
        </CardTitle>
        <CardDescription>
          Frase {lector.indice + 1} de {lector.total} en bucle
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-2xl border border-border/70 bg-muted/60 px-6 py-10 text-center transition-colors duration-300">
          <p className="text-2xl font-semibold leading-snug">{frase.coreano}</p>
          {frase.romanizacion ? (
            <p className="text-sm text-muted-foreground">{frase.romanizacion}</p>
          ) : null}
          {frase.traduccion ? (
            <p className="text-sm text-muted-foreground">{frase.traduccion}</p>
          ) : null}
        </div>
        <div className="flex items-center justify-center gap-4">
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className="rounded-full transition-transform duration-200 hover:scale-105 active:scale-95"
            aria-label="Frase anterior"
            onClick={lector.anterior}
          >
            <SkipBackIcon />
          </Button>
          <Button
            type="button"
            size="icon-lg"
            aria-label={lector.reproduciendo ? 'Pausar' : 'Reproducir'}
            onClick={alternar}
            className={cn(
              'size-16 rounded-full shadow-flotante transition-transform duration-200 hover:scale-105 active:scale-95',
              lector.reproduciendo && 'ring-4 ring-primary/25',
            )}
          >
            {lector.reproduciendo ? (
              <PauseIcon className="size-6" />
            ) : (
              <PlayIcon className="size-6" />
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className="rounded-full transition-transform duration-200 hover:scale-105 active:scale-95"
            aria-label="Frase siguiente"
            onClick={lector.siguiente}
          >
            <SkipForwardIcon />
          </Button>
        </div>
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/70 bg-card/60 p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Pausa entre frases
          </span>
          <div className="flex flex-wrap justify-center gap-2">
            {PAUSAS_AUDIO.map((opcion) => (
              <Button
                key={opcion}
                type="button"
                variant={lector.pausa === opcion ? 'default' : 'outline'}
                size="sm"
                className="rounded-full active:scale-[0.98]"
                aria-pressed={lector.pausa === opcion}
                onClick={() => lector.setPausa(opcion)}
              >
                {opcion} s
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <EtiquetaMotorVoz />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
