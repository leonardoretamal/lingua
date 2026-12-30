'use client'

import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { EstadoError } from '@lingua/ui/components/estado-error'
import { cn } from '@lingua/ui/lib/utils'
import {
  CircleXIcon,
  LoaderCircleIcon,
  MicIcon,
  MicOffIcon,
  PhoneIcon,
  PhoneOffIcon,
  RefreshCwIcon,
  Volume2Icon,
  VolumeXIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { describirFaseLlamada, type FaseLlamada } from '@/lib/llamada-fase'
import { romanizar, tieneHangul } from '@/lib/voz/romanizacion'

export type EstadoAvatar = 'llamando' | 'hablando' | 'reposo'

export function formatearDuracion(segundos: number): string {
  const minutos = Math.floor(segundos / 60)
  const resto = segundos % 60
  const textoMinutos = String(minutos).padStart(2, '0')
  const textoSegundos = String(resto).padStart(2, '0')

  return `${textoMinutos}:${textoSegundos}`
}

export function useTemporizadorLlamada(activo: boolean): number {
  const [segundos, setSegundos] = useState(0)

  useEffect(() => {
    if (!activo) {
      return
    }

    const identificador = window.setInterval(() => {
      setSegundos((actual) => actual + 1)
    }, 1000)

    return () => {
      window.clearInterval(identificador)
    }
  }, [activo])

  return segundos
}

export function AvatarLlamada({ estado }: { estado: EstadoAvatar }) {
  const conPulso = estado !== 'reposo'

  return (
    <span
      className={cn(
        'grid size-24 place-items-center rounded-full bg-primary/10 text-primary [&_svg]:size-10',
        conPulso && 'animate-latido',
      )}
      aria-hidden="true"
    >
      <PhoneIcon />
    </span>
  )
}

interface PropsBotonAltavoz {
  altavoz: boolean
  deshabilitado?: boolean
  onCambiarAltavoz: (siguiente: boolean) => void
}

export function BotonAltavozLlamada({
  altavoz,
  deshabilitado,
  onCambiarAltavoz,
}: PropsBotonAltavoz) {
  return (
    <Button
      type="button"
      variant={altavoz ? 'default' : 'outline'}
      disabled={deshabilitado}
      aria-pressed={altavoz}
      aria-label={altavoz ? 'Apagar altavoz' : 'Encender altavoz'}
      onClick={() => onCambiarAltavoz(!altavoz)}
      className="h-11 rounded-full px-5 text-sm active:scale-[0.98]"
    >
      {altavoz ? <Volume2Icon aria-hidden="true" /> : <VolumeXIcon aria-hidden="true" />}
      {altavoz ? 'Altavoz encendido' : 'Altavoz apagado'}
    </Button>
  )
}

interface PropsIntroLlamada {
  encabezado: string
  tema: string
  unidadTitulo?: string
  leccionTitulo?: string
  altavoz: boolean
  deshabilitado: boolean
  onCambiarAltavoz: (siguiente: boolean) => void
  onEmpezar: () => void
}

export function PantallaIntroLlamada({
  encabezado,
  tema,
  unidadTitulo,
  leccionTitulo,
  altavoz,
  deshabilitado,
  onCambiarAltavoz,
  onEmpezar,
}: PropsIntroLlamada) {
  const ubicacion = [unidadTitulo, leccionTitulo].filter((texto) => Boolean(texto)).join(' · ')

  return (
    <div className="mx-auto flex w-full max-w-lg animate-entrada flex-col items-center gap-5 rounded-3xl border border-border bg-card px-6 py-8 text-center shadow-flotante">
      <div className="relative grid size-32 place-items-center">
        <span
          className="absolute inset-0 animate-latido rounded-full border border-primary/25"
          aria-hidden="true"
        />
        <span
          className="absolute inset-4 animate-latido rounded-full border border-primary/40 [animation-delay:350ms]"
          aria-hidden="true"
        />
        <span
          className="relative grid size-20 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow [&_svg]:size-8"
          aria-hidden="true"
        >
          <PhoneIcon />
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          {encabezado}
        </p>
        <h2 className="font-display text-2xl leading-tight font-semibold tracking-tight">
          La otra persona te está llamando
        </h2>
        <p className="text-sm text-muted-foreground">
          Tema: {tema}. Escucha y responde en coreano por voz.
        </p>
        {ubicacion ? <p className="text-xs text-muted-foreground">{ubicacion}</p> : null}
      </div>
      <BotonAltavozLlamada
        altavoz={altavoz}
        deshabilitado={deshabilitado}
        onCambiarAltavoz={onCambiarAltavoz}
      />
      <Button
        type="button"
        onClick={onEmpezar}
        disabled={deshabilitado}
        className="h-14 w-full rounded-full text-base active:scale-[0.98]"
      >
        <PhoneIcon aria-hidden="true" />
        Empezar llamada
      </Button>
      <p className="text-xs text-muted-foreground">
        Al empezar, activa el micrófono con el botón y escucha la apertura. La llamada es solo por
        voz.
      </p>
    </div>
  )
}

export function AvisoSinVozCoreana() {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-left"
    >
      <VolumeXIcon className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold">No hay una voz coreana disponible</p>
        <p className="text-sm text-muted-foreground">
          Instala una voz coreana en los ajustes de idioma y texto a voz del dispositivo para oír a
          la otra persona. Mientras tanto, lee los subtítulos y responde por voz: la llamada sigue
          funcionando.
        </p>
      </div>
    </div>
  )
}

interface PropsAvisoEscucha {
  mensaje: string
  microfonoPausado: boolean
  onVolverAEscuchar: () => void
}

export function AvisoEscuchaLlamada({
  mensaje,
  microfonoPausado,
  onVolverAEscuchar,
}: PropsAvisoEscucha) {
  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-xl border border-border bg-muted/60 p-3 text-left"
    >
      <p className="text-sm">{mensaje}</p>
      {microfonoPausado ? (
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={onVolverAEscuchar}
          >
            <MicIcon aria-hidden="true" />
            Volver a escuchar
          </Button>
        </div>
      ) : null}
    </div>
  )
}

interface PropsAvisoErrorTurno {
  mensaje: string
  onReintentar: () => void
}

export function AvisoErrorTurno({ mensaje, onReintentar }: PropsAvisoErrorTurno) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-left"
    >
      <p className="text-sm">{mensaje}</p>
      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={onReintentar}
        >
          <RefreshCwIcon aria-hidden="true" />
          Reintentar turno
        </Button>
      </div>
    </div>
  )
}

export interface SubtituloIa {
  coreano: string
  romanizacion?: string
  traduccion?: string
}

interface PropsSubtitulos {
  mensajeIa: SubtituloIa | null
  transcripcionPropia: string | null
  transcripcionEnVivo?: string | null
  fase: FaseLlamada
  silenciado: boolean
  grabando?: boolean
  transcribiendo?: boolean
}

export function SubtitulosLlamada({
  mensajeIa,
  transcripcionPropia,
  transcripcionEnVivo,
  fase,
  silenciado,
  grabando,
  transcribiendo,
}: PropsSubtitulos) {
  const estaGrabando = grabando ?? fase === 'escuchando'
  const estaTranscribiendo = transcribiendo ?? fase === 'pensando'

  return (
    <section
      aria-live="polite"
      aria-label="Subtítulos de la llamada"
      className="flex min-h-28 flex-col gap-3 rounded-xl border border-border bg-card p-4"
    >
      {fase === 'pensando' ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircleIcon className="size-4 animate-spin" aria-hidden="true" />
          Pensando...
        </p>
      ) : (
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            La otra persona
          </p>
          {mensajeIa ? (
            <>
              <p className="font-sans text-base font-medium">{mensajeIa.coreano}</p>
              {mensajeIa.traduccion ? (
                <p className="text-sm text-muted-foreground">{mensajeIa.traduccion}</p>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Conectando…</p>
          )}
        </div>
      )}
      <div className="flex flex-col gap-1 border-t border-border pt-3">
        <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Tú
        </p>
        {silenciado ? (
          <p className="text-sm text-muted-foreground">Micrófono apagado. Actívalo para hablar.</p>
        ) : estaGrabando ? (
          <>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <span
                className="size-2 animate-latido rounded-full bg-destructive"
                aria-hidden="true"
              />
              Escuchando... habla en coreano.
            </p>
            {transcripcionEnVivo ? (
              <div className="flex flex-col gap-0.5">
                <p className="font-sans text-sm font-medium break-words">{transcripcionEnVivo}</p>
                <p className="text-xs break-words text-muted-foreground">
                  {romanizar(transcripcionEnVivo)}
                </p>
              </div>
            ) : null}
          </>
        ) : estaTranscribiendo ? (
          <>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircleIcon className="size-4 animate-spin" aria-hidden="true" />
              Transcribiendo...
            </p>
            {transcripcionEnVivo ? (
              <div className="flex flex-col gap-0.5">
                <p className="font-sans text-sm font-medium break-words">{transcripcionEnVivo}</p>
                <p className="text-xs break-words text-muted-foreground">
                  {romanizar(transcripcionEnVivo)}
                </p>
              </div>
            ) : null}
          </>
        ) : transcripcionPropia ? (
          <div className="flex flex-col gap-0.5">
            <p className="font-sans text-sm font-medium break-words">{transcripcionPropia}</p>
            <p className="text-xs break-words text-muted-foreground">
              {romanizar(transcripcionPropia)}
            </p>
          </div>
        ) : fase === 'error' ? (
          <p className="text-sm text-destructive">No se pudo responder. Reintenta el turno.</p>
        ) : (
          <p className="text-sm text-muted-foreground">Espera tu turno o activa el micrófono.</p>
        )}
      </div>
    </section>
  )
}

interface PropsIndicadorFase {
  fase: FaseLlamada
  silenciado: boolean
}

export function IndicadorFaseLlamada({ fase, silenciado }: PropsIndicadorFase) {
  const texto = silenciado ? 'Micrófono silenciado' : describirFaseLlamada(fase)

  return (
    <p
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 text-sm font-medium"
    >
      {silenciado ? (
        <MicOffIcon className="size-4 text-muted-foreground" aria-hidden="true" />
      ) : fase === 'escuchando' ? (
        <span className="size-2 animate-latido rounded-full bg-destructive" aria-hidden="true" />
      ) : fase === 'pensando' ? (
        <LoaderCircleIcon
          className="size-4 animate-spin text-muted-foreground"
          aria-hidden="true"
        />
      ) : fase === 'error' ? (
        <CircleXIcon className="size-4 text-destructive" aria-hidden="true" />
      ) : (
        <Volume2Icon className="size-4 text-primary" aria-hidden="true" />
      )}
      <span
        className={
          silenciado ? 'text-muted-foreground' : fase === 'error' ? 'text-destructive' : undefined
        }
      >
        {texto}
      </span>
    </p>
  )
}

interface PropsControles {
  silenciado: boolean
  altavoz: boolean
  deshabilitado: boolean
  onCambiarSilenciado: (siguiente: boolean) => void
  onCambiarAltavoz: (siguiente: boolean) => void
}

export function ControlesLlamada({
  silenciado,
  altavoz,
  deshabilitado,
  onCambiarSilenciado,
  onCambiarAltavoz,
}: PropsControles) {
  return (
    <div className="flex items-center justify-center gap-2">
      <Button
        type="button"
        variant={silenciado ? 'default' : 'outline'}
        disabled={deshabilitado}
        aria-pressed={silenciado}
        aria-label={silenciado ? 'Activar micrófono' : 'Silenciar micrófono'}
        onClick={() => onCambiarSilenciado(!silenciado)}
        className="h-11 flex-1 rounded-full px-3 text-xs active:scale-[0.98] sm:text-sm"
      >
        {silenciado ? <MicOffIcon aria-hidden="true" /> : <MicIcon aria-hidden="true" />}
        {silenciado ? 'Activar micrófono' : 'Silenciar'}
      </Button>
      <Button
        type="button"
        variant={altavoz ? 'default' : 'outline'}
        disabled={deshabilitado}
        aria-pressed={altavoz}
        aria-label={altavoz ? 'Apagar altavoz' : 'Encender altavoz'}
        onClick={() => onCambiarAltavoz(!altavoz)}
        className="h-11 flex-1 rounded-full text-sm active:scale-[0.98]"
      >
        {altavoz ? <Volume2Icon aria-hidden="true" /> : <VolumeXIcon aria-hidden="true" />}
        Altavoz
      </Button>
    </div>
  )
}

export function ErrorMicrofonoLlamada({ onReintentar }: { onReintentar: () => void }) {
  return (
    <EstadoError
      titulo="No se pudo usar el micrófono"
      descripcion="Permite el micrófono en el navegador y toca Reintentar para seguir con la llamada."
      onReintentar={onReintentar}
    />
  )
}

interface PropsBotonColgar {
  etiqueta: string
  deshabilitado?: boolean
  cargando?: boolean
  onClick?: () => void
  href?: string
}

export function BotonColgar({
  etiqueta,
  deshabilitado,
  cargando,
  onClick,
  href,
}: PropsBotonColgar) {
  const contenido = (
    <>
      {cargando ? (
        <LoaderCircleIcon className="size-5 animate-spin" aria-hidden="true" />
      ) : (
        <PhoneOffIcon aria-hidden="true" />
      )}
      {cargando ? 'Evaluando…' : etiqueta}
    </>
  )

  if (href) {
    return (
      <Button
        type="button"
        variant="destructive"
        disabled={deshabilitado}
        nativeButton={false}
        render={<Link href={href} />}
        className="h-12 w-full rounded-full text-base active:scale-[0.98]"
      >
        {contenido}
      </Button>
    )
  }

  return (
    <Button
      type="button"
      variant="destructive"
      disabled={deshabilitado || cargando}
      onClick={onClick}
      className="h-12 w-full rounded-full text-base active:scale-[0.98]"
    >
      {contenido}
    </Button>
  )
}

export interface FilaTranscripcion {
  id: string
  rol: 'usuario' | 'asistente'
  coreano: string
  traduccion?: string
}

export function PanelTranscripcion({ mensajes }: { mensajes: FilaTranscripcion[] }) {
  if (mensajes.length === 0) {
    return null
  }

  return (
    <details className="rounded-xl border border-border bg-card px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium">
        Ver transcripción completa ({mensajes.length})
      </summary>
      <ol className="mt-3 flex flex-col gap-3">
        {mensajes.map((mensaje) => (
          <li key={mensaje.id} className="flex flex-col gap-0.5 text-sm">
            <span className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {mensaje.rol === 'asistente' ? 'La otra persona' : 'Tú'}
            </span>
            <span className="flex items-start justify-between gap-2">
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-sans font-medium">{mensaje.coreano}</span>
                {mensaje.rol === 'usuario' && tieneHangul(mensaje.coreano) ? (
                  <span className="text-xs text-muted-foreground">
                    {romanizar(mensaje.coreano)}
                  </span>
                ) : null}
              </span>
              {mensaje.rol === 'asistente' ? (
                <BotonAudio texto={mensaje.coreano} etiqueta="Reproducir respuesta" />
              ) : null}
            </span>
            {mensaje.traduccion ? (
              <span className="text-muted-foreground">{mensaje.traduccion}</span>
            ) : null}
          </li>
        ))}
      </ol>
    </details>
  )
}
