'use client'

import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { EstadoError } from '@lingua/ui/components/estado-error'
import { cn } from '@lingua/ui/lib/utils'
import {
  LoaderCircleIcon,
  MicIcon,
  MicOffIcon,
  PhoneIcon,
  PhoneOffIcon,
  Volume2Icon,
  VolumeXIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { describirFaseLlamada, type FaseLlamada } from '@/lib/llamada-fase'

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

export interface SubtituloIa {
  coreano: string
  romanizacion?: string
  traduccion?: string
}

interface PropsSubtitulos {
  mensajeIa: SubtituloIa | null
  transcripcionPropia: string | null
  fase: FaseLlamada
}

export function SubtitulosLlamada({ mensajeIa, transcripcionPropia, fase }: PropsSubtitulos) {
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
        {fase === 'escuchando' ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span
              className="size-2 animate-latido rounded-full bg-destructive"
              aria-hidden="true"
            />
            Escuchando... habla en coreano.
          </p>
        ) : transcripcionPropia ? (
          <p className="text-sm">{transcripcionPropia}</p>
        ) : (
          <p className="text-sm text-muted-foreground">
            El micrófono se abre solo tras la respuesta.
          </p>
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
      ) : (
        <Volume2Icon className="size-4 text-primary" aria-hidden="true" />
      )}
      <span className={silenciado ? 'text-muted-foreground' : undefined}>{texto}</span>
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
        className="h-11 flex-1 rounded-full text-sm active:scale-[0.98]"
      >
        {silenciado ? <MicOffIcon aria-hidden="true" /> : <MicIcon aria-hidden="true" />}
        {silenciado ? 'Silenciado' : 'Silenciar'}
      </Button>
      <Button
        type="button"
        variant={altavoz ? 'outline' : 'default'}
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
      descripcion="Revisa el permiso del navegador e inténtalo de nuevo. Alternativa sin micrófono: usa Escribir en su lugar, la lección se completa igual con texto."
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
              <span className="font-sans font-medium">{mensaje.coreano}</span>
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
