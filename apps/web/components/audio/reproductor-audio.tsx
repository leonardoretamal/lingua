'use client'

import { Button } from '@lingua/ui/components/button'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { EtiquetaMotorVoz } from '@lingua/ui/components/etiqueta-motor-voz'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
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
      <TarjetaSuperficie className="flex flex-col items-center gap-4 text-center">
        <EstadoVacio
          titulo="Sin frases"
          descripcion="Esta lección todavía no tiene frases para escuchar."
          icono={<HeadphonesIcon aria-hidden="true" />}
        />
      </TarjetaSuperficie>
    )
  }

  const progreso = lector.total > 0 ? ((lector.indice + 1) / lector.total) * 100 : 0

  return (
    <TarjetaSuperficie className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-1 text-center">
        <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          Reproduciendo en bucle
        </span>
        <h2 className="font-display text-xl leading-snug font-semibold tracking-tight">{titulo}</h2>
        <p className="text-sm text-muted-foreground">
          Frase {lector.indice + 1} de {lector.total}
        </p>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
          style={{ width: `${progreso}%` }}
        />
      </div>

      <div className="flex min-h-36 flex-col items-center justify-center gap-3 rounded-3xl border border-glass-border bg-card/70 px-6 py-10 text-center">
        <p className="font-sans text-3xl leading-snug font-semibold">{frase.coreano}</p>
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
            'size-20 rounded-full shadow-glow transition-transform duration-200 hover:scale-105 active:scale-95',
            lector.reproduciendo && 'ring-4 ring-primary/25',
          )}
        >
          {lector.reproduciendo ? (
            <PauseIcon className="size-7" />
          ) : (
            <PlayIcon className="size-7" />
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

      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/60 bg-card/60 p-4">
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
              className="min-h-11 min-w-11 rounded-full active:scale-[0.98]"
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
    </TarjetaSuperficie>
  )
}
