'use client'

import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { EtiquetaMotorVoz } from '@lingua/ui/components/etiqueta-motor-voz'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { cn } from '@lingua/ui/lib/utils'
import {
  CheckCircle2Icon,
  HeadphonesIcon,
  LoaderCircleIcon,
  MicIcon,
  PauseIcon,
  PlayIcon,
  SkipBackIcon,
  SkipForwardIcon,
  SquareIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { EtiquetaMotorTranscripcion } from '@/components/audio/etiqueta-motor-transcripcion'
import { PreparacionVoz, TranscripcionEnVivo } from '@/components/audio/transcripcion-en-vivo'
import {
  PAUSAS_AUDIO,
  REPETICIONES_AUDIO,
  VELOCIDADES_AUDIO,
  useLectorAudio,
} from '@/hooks/use-lector-audio'
import { useTranscripcion } from '@/hooks/use-transcripcion'
import type { FraseAudio } from '@/lib/audio-frases'
import { compararPronunciacion, type ResultadoPronunciacion } from '@/lib/voz/comparacion'
import { romanizar } from '@/lib/voz/romanizacion'

interface PropsReproductorAudio {
  titulo: string
  leccionSlug: string
  frases: FraseAudio[]
}

export function ReproductorAudio({ titulo, leccionSlug, frases }: PropsReproductorAudio) {
  const lector = useLectorAudio({ titulo, frases })
  const eventoEnviado = useRef(false)
  const inicioGrabacion = useRef<number | null>(null)
  const [resultado, setResultado] = useState<ResultadoPronunciacion | null>(null)
  const [transcripcion, setTranscripcion] = useState<string | null>(null)
  const frase = frases[lector.indice]

  useEffect(() => {
    setResultado(null)
    setTranscripcion(null)
  }, [lector.indice])

  function compararConLaFrase(texto: string, duracionMs: number | null) {
    if (!frase) {
      return
    }

    setTranscripcion(texto)
    setResultado(compararPronunciacion(frase.coreano, texto, duracionMs))
  }

  const {
    estado,
    progreso: progresoModelo,
    enVivo,
    motor,
    iniciar,
    detener,
  } = useTranscripcion({
    onAutoDetener: (texto) => {
      // El auto-stop llega después de transcribir, así que su tiempo no mide
      // el habla. Se compara solo por sonido.
      inicioGrabacion.current = null

      if (texto) {
        compararConLaFrase(texto, null)
      }
    },
  })

  const grabando = estado === 'grabando'
  const transcribiendo = estado === 'transcribiendo'
  const cargando = estado === 'cargando'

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

  async function alternarGrabacion() {
    if (grabando) {
      const duracionMs =
        inicioGrabacion.current === null ? null : performance.now() - inicioGrabacion.current
      inicioGrabacion.current = null
      const texto = await detener()

      if (texto) {
        compararConLaFrase(texto, duracionMs)
      }

      return
    }

    lector.detener()
    setResultado(null)
    setTranscripcion(null)
    // El cronómetro arranca cuando el micrófono ya está grabando: si se toma
    // antes, el tiempo del permiso inflaría la duración.
    const empezo = await iniciar()
    inicioGrabacion.current = empezo ? performance.now() : null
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
  const avisoVoz =
    lector.estadoVoz === 'sin-soporte'
      ? 'Tu navegador no permite reproducir audio. Puedes seguir leyendo las frases, pero no se escucharán.'
      : lector.estadoVoz === 'sin-coreana'
        ? 'Este dispositivo no tiene una voz en coreano instalada. La frase se leerá con la voz del sistema y puede sonar distinta. Instala una voz coreana en los ajustes de idioma si quieres acercarte más.'
        : null

  return (
    <TarjetaSuperficie className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-1 text-center">
        <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          {lector.repeticiones > 1 ? 'Repitiendo en bucle' : 'Reproduciendo en bucle'}
        </span>
        <h2 className="font-display text-xl leading-snug font-semibold tracking-tight">{titulo}</h2>
        <p className="text-sm text-muted-foreground">
          Frase {lector.indice + 1} de {lector.total}
        </p>
        {lector.repeticiones > 1 ? (
          <Badge variant="periwinkle">
            Repetición {lector.repeticionActual} de {lector.repeticiones}
          </Badge>
        ) : null}
      </div>

      <p className="sr-only" aria-live="polite">
        {`Frase ${lector.indice + 1} de ${lector.total}: ${frase.coreano}`}
      </p>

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

      {avisoVoz ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4"
        >
          <TriangleAlertIcon className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">{avisoVoz}</p>
        </div>
      ) : null}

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
          aria-pressed={lector.reproduciendo}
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

      <div className="flex flex-col gap-4 rounded-2xl border border-border/60 bg-card/60 p-4">
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Repeticiones por frase
          </span>
          <div
            className="flex flex-wrap justify-center gap-2"
            role="group"
            aria-label="Repeticiones por frase"
          >
            {REPETICIONES_AUDIO.map((opcion) => (
              <Button
                key={opcion}
                type="button"
                variant={lector.repeticiones === opcion ? 'default' : 'outline'}
                size="sm"
                className="min-h-11 min-w-11 rounded-full active:scale-[0.98]"
                aria-pressed={lector.repeticiones === opcion}
                aria-label={`Repetir ${opcion} ${opcion === 1 ? 'vez' : 'veces'}`}
                onClick={() => lector.setRepeticiones(opcion)}
              >
                {opcion}x
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Velocidad
          </span>
          <div
            className="flex flex-wrap justify-center gap-2"
            role="group"
            aria-label="Velocidad de la voz"
          >
            {VELOCIDADES_AUDIO.map((opcion) => (
              <Button
                key={opcion}
                type="button"
                variant={lector.velocidad === opcion ? 'default' : 'outline'}
                size="sm"
                className="min-h-11 min-w-11 rounded-full active:scale-[0.98]"
                aria-pressed={lector.velocidad === opcion}
                aria-label={`Velocidad ${opcion}`}
                onClick={() => lector.setVelocidad(opcion)}
              >
                {opcion}x
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Pausa entre frases
          </span>
          <div
            className="flex flex-wrap justify-center gap-2"
            role="group"
            aria-label="Pausa entre frases"
          >
            {PAUSAS_AUDIO.map((opcion) => (
              <Button
                key={opcion}
                type="button"
                variant={lector.pausa === opcion ? 'default' : 'outline'}
                size="sm"
                className="min-h-11 min-w-11 rounded-full active:scale-[0.98]"
                aria-pressed={lector.pausa === opcion}
                aria-label={`Pausa de ${opcion} segundos`}
                onClick={() => lector.setPausa(opcion)}
              >
                {opcion} s
              </Button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center gap-2">
          {lector.nombreVoz ? (
            <span className="text-xs text-muted-foreground">Voz: {lector.nombreVoz}</span>
          ) : null}
          <EtiquetaMotorVoz />
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-card/60 p-4">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium">Compara tu pronunciación</span>
          <p className="text-xs text-muted-foreground">
            Graba la frase y te decimos qué tan cerca quedó del coreano.
          </p>
          <p id="aviso-grabacion" className="text-xs text-muted-foreground">
            El reconocimiento se hace en tu dispositivo y tu voz no sale de aquí. Si no está
            disponible, la grabación se envía para transcribirla y no se guarda en Lingua.
          </p>
        </div>
        <EtiquetaMotorTranscripcion motor={motor} cargando={cargando} progreso={progresoModelo} />
        <Button
          type="button"
          variant={grabando ? 'destructive' : 'outline'}
          className="min-h-11 self-start rounded-full"
          disabled={transcribiendo || cargando}
          aria-busy={transcribiendo || cargando}
          aria-describedby="aviso-grabacion"
          onClick={() => void alternarGrabacion()}
        >
          {transcribiendo || cargando ? (
            <LoaderCircleIcon
              className="motion-safe:animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : grabando ? (
            <SquareIcon aria-hidden="true" />
          ) : (
            <MicIcon aria-hidden="true" />
          )}
          {cargando
            ? 'Preparando...'
            : transcribiendo
              ? 'Transcribiendo...'
              : grabando
                ? 'Detener'
                : 'Grabar y comparar'}
        </Button>
        <PreparacionVoz estado={estado} progreso={progresoModelo} />
        {enVivo && (grabando || transcribiendo) ? (
          <TranscripcionEnVivo texto={enVivo} etiqueta="Lo que estás diciendo" />
        ) : null}
        {resultado ? (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              'flex items-start gap-3 rounded-xl border p-3',
              resultado.correcto
                ? 'border-success/40 bg-success/10'
                : 'border-warning/40 bg-warning/10',
            )}
          >
            {resultado.correcto ? (
              <CheckCircle2Icon
                className="mt-0.5 size-5 shrink-0 text-success"
                aria-hidden="true"
              />
            ) : (
              <TriangleAlertIcon
                className="mt-0.5 size-5 shrink-0 text-warning"
                aria-hidden="true"
              />
            )}
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium">
                {resultado.correcto ? 'Se entendió bien' : 'Casi lo logras'}: {resultado.puntaje} de
                100
              </p>
              <p className="text-xs text-muted-foreground">{resultado.explicacion}</p>
              <p className="text-xs text-muted-foreground">
                Sonidos{' '}
                <span className="font-medium text-foreground">{resultado.puntajeFonetico}</span>
                {resultado.puntajeRitmo === null ? null : (
                  <>
                    {' · '}Ritmo{' '}
                    <span className="font-medium text-foreground">{resultado.puntajeRitmo}</span>
                  </>
                )}
              </p>
              {transcripcion ? (
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-muted-foreground">Lo que dijiste</p>
                  <p className="font-sans text-sm font-medium break-words">{transcripcion}</p>
                  <p className="text-xs break-words text-muted-foreground">
                    {romanizar(transcripcion)}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </TarjetaSuperficie>
  )
}
