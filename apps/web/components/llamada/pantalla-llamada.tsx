'use client'

import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { cn } from '@lingua/ui/lib/utils'
import { LoaderCircleIcon, MicIcon, PhoneIcon, PhoneOffIcon, SquareIcon } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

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
  enviando: boolean
  grabando: boolean
  transcribiendo: boolean
}

export function SubtitulosLlamada({
  mensajeIa,
  transcripcionPropia,
  enviando,
  grabando,
  transcribiendo,
}: PropsSubtitulos) {
  return (
    <section
      aria-live="polite"
      aria-label="Subtítulos de la llamada"
      className="flex min-h-28 flex-col gap-3 rounded-xl border border-border bg-card p-4"
    >
      {enviando ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircleIcon className="size-4 animate-spin" aria-hidden="true" />
          La otra persona está hablando...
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
        {grabando ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span
              className="size-2 animate-latido rounded-full bg-destructive"
              aria-hidden="true"
            />
            Escuchando… habla ahora.
          </p>
        ) : transcribiendo ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircleIcon className="size-4 animate-spin" aria-hidden="true" />
            Transcribiendo…
          </p>
        ) : transcripcionPropia ? (
          <p className="text-sm">{transcripcionPropia}</p>
        ) : (
          <p className="text-sm text-muted-foreground">Toca el micrófono y habla en coreano.</p>
        )}
      </div>
    </section>
  )
}

interface PropsBotonMicrofono {
  grabando: boolean
  deshabilitado: boolean
  transcribiendo: boolean
  onClick: () => void
}

export function BotonMicrofonoLlamada({
  grabando,
  deshabilitado,
  transcribiendo,
  onClick,
}: PropsBotonMicrofono) {
  return (
    <Button
      type="button"
      variant={grabando ? 'destructive' : 'default'}
      disabled={deshabilitado}
      onClick={onClick}
      aria-label={grabando ? 'Detener y enviar' : 'Toca para hablar'}
      className={cn(
        'h-14 w-full rounded-full text-base active:scale-[0.98]',
        grabando && 'animate-latido',
      )}
    >
      {transcribiendo ? (
        <LoaderCircleIcon className="size-5 animate-spin" aria-hidden="true" />
      ) : grabando ? (
        <SquareIcon aria-hidden="true" />
      ) : (
        <MicIcon aria-hidden="true" />
      )}
      {transcribiendo ? 'Transcribiendo…' : grabando ? 'Toca para enviar' : 'Toca para hablar'}
    </Button>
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
