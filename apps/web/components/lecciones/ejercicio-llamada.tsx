'use client'

import type {
  ContextoLlamada,
  MensajeConversacion,
  MetadataProveedorIa,
  NivelCEFR,
  PayloadLlamada,
  ResultadoEjercicio,
} from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { Input } from '@lingua/ui/components/input'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import { LoaderCircleIcon, MicIcon, PhoneIcon, SendIcon, SquareIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import { useTranscripcion } from '@/hooks/use-transcripcion'
import { solicitarConversacion } from '@/lib/ia/cliente'

interface PropsEjercicioLlamada {
  payload: PayloadLlamada
  nivel: NivelCEFR
  contexto?: ContextoLlamada | null
  encabezado?: string
  bloqueado: boolean
  onResultado: (resultado: ResultadoEjercicio) => void
}

interface MensajeVista {
  id: string
  rol: 'usuario' | 'asistente'
  coreano: string
  romanizacion?: string
  traduccion?: string
  correccion?: string
}

export function EjercicioLlamada({
  payload,
  nivel,
  contexto,
  encabezado = 'Llamada con IA',
  bloqueado,
  onResultado,
}: PropsEjercicioLlamada) {
  const [mensajes, setMensajes] = useState<MensajeVista[]>([
    { id: 'apertura', rol: 'asistente', ...payload.apertura },
  ])
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [hablando, setHablando] = useState(false)
  const [metadata, setMetadata] = useState<MetadataProveedorIa | null>(null)
  const { estado, iniciar, detener } = useTranscripcion()
  const habladosRef = useRef<Set<string>>(new Set())

  const intercambios = mensajes.filter((mensaje) => mensaje.rol === 'usuario').length
  const minimo = payload.minimoIntercambios ?? 4
  const puedeTerminar = intercambios >= minimo
  const grabando = estado === 'grabando'

  // La IA habla sola con la voz del navegador: cada respuesta nueva se
  // reproduce al llegar y se cancela la anterior para que nunca suenen dos
  // voces a la vez. Al desmontar se corta el audio pendiente.
  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel()
    }
  }, [])

  useEffect(() => {
    const ultimo = mensajes[mensajes.length - 1]

    if (!ultimo || ultimo.rol !== 'asistente' || habladosRef.current.has(ultimo.id)) {
      return
    }

    habladosRef.current.add(ultimo.id)

    if (!('speechSynthesis' in window)) {
      return
    }

    window.speechSynthesis.cancel()
    const locucion = new SpeechSynthesisUtterance(ultimo.coreano)
    locucion.lang = 'ko-KR'
    locucion.onend = () => setHablando(false)
    locucion.onerror = () => setHablando(false)
    setHablando(true)
    window.speechSynthesis.speak(locucion)
  }, [mensajes])

  async function enviar() {
    const limpio = texto.trim()

    if (!limpio || enviando || bloqueado) {
      return
    }

    window.speechSynthesis?.cancel()
    setHablando(false)
    const mensajeUsuario: MensajeVista = {
      id: crypto.randomUUID(),
      rol: 'usuario',
      coreano: limpio,
    }
    const historial: MensajeConversacion[] = [...mensajes, mensajeUsuario].map((mensaje) => ({
      rol: mensaje.rol,
      coreano: mensaje.coreano,
      romanizacion: mensaje.romanizacion,
      traduccion: mensaje.traduccion,
    }))

    setMensajes((actual) => [...actual, mensajeUsuario])
    setTexto('')
    setEnviando(true)

    try {
      const respuesta = await solicitarConversacion({
        historial,
        nivel,
        tema: payload.tema,
        situacion: payload.situacion,
        ...(contexto ? { contexto } : {}),
      })
      setMetadata(respuesta.metadata)
      setMensajes((actual) => [
        ...actual,
        { id: crypto.randomUUID(), rol: 'asistente', ...respuesta.mensaje },
      ])
    } catch (excepcion) {
      toast.add({
        title: 'Se cortó la llamada',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setEnviando(false)
    }
  }

  async function alternarMicrofono() {
    if (grabando) {
      const transcripcion = await detener()

      if (transcripcion) {
        setTexto(transcripcion)
      }

      return
    }

    await iniciar()
  }

  return (
    <div className="mx-auto flex w-full max-w-lg animate-entrada flex-col gap-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <span
          className={cn(
            'grid size-14 place-items-center rounded-xl bg-primary/10 text-primary [&_svg]:size-6',
            hablando && 'animate-latido',
          )}
          aria-hidden="true"
        >
          <PhoneIcon />
        </span>
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          {encabezado}
        </p>
        <p className="font-display text-xl leading-tight font-semibold tracking-tight">
          {payload.tema}
        </p>
        {payload.situacion ? (
          <p className="text-sm text-muted-foreground">{payload.situacion}</p>
        ) : null}
        {contexto ? (
          <p className="text-xs text-muted-foreground">
            {contexto.unidadTitulo} · {contexto.leccionTitulo}
          </p>
        ) : null}
      </div>
      <div className="flex max-h-[50dvh] flex-col gap-3 overflow-y-auto rounded-3xl border border-glass-border bg-glass/70 p-4 shadow-glass backdrop-blur-md">
        {mensajes.map((mensaje) => (
          <div
            key={mensaje.id}
            className={cn(
              'flex max-w-[85%] flex-col gap-1 rounded-2xl px-3.5 py-2.5 text-sm shadow-flotante transition-colors duration-200',
              mensaje.rol === 'usuario'
                ? 'self-end rounded-br-md bg-primary/12 ring-1 ring-primary/20'
                : 'self-start rounded-bl-md bg-card ring-1 ring-border/60',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-sans font-medium">{mensaje.coreano}</span>
                {mensaje.romanizacion ? (
                  <span className="text-xs text-muted-foreground">{mensaje.romanizacion}</span>
                ) : null}
                {mensaje.traduccion ? <span>{mensaje.traduccion}</span> : null}
              </div>
              {mensaje.rol === 'asistente' ? (
                <BotonAudio texto={mensaje.coreano} etiqueta="Reproducir respuesta" />
              ) : null}
            </div>
            {mensaje.correccion ? (
              <p className="rounded-xl bg-background/60 px-2 py-1 text-xs text-muted-foreground">
                {mensaje.correccion}
              </p>
            ) : null}
          </div>
        ))}
        {enviando ? (
          <div className="flex items-center gap-2 self-start rounded-2xl bg-card px-3.5 py-2.5 text-sm text-muted-foreground ring-1 ring-border/60">
            <LoaderCircleIcon className="size-4 animate-spin" aria-hidden="true" />
            La otra persona está hablando...
          </div>
        ) : null}
      </div>
      <form
        className="flex items-center gap-2"
        onSubmit={(evento) => {
          evento.preventDefault()
          void enviar()
        }}
      >
        <Input
          value={texto}
          disabled={bloqueado || enviando}
          placeholder="Escribe o dicta tu respuesta"
          aria-label="Tu respuesta"
          onChange={(evento) => setTexto(evento.target.value)}
          className="h-11 rounded-full border-border/60 px-4"
        />
        <Button
          type="button"
          variant={grabando ? 'destructive' : 'outline'}
          size="icon"
          disabled={bloqueado || enviando}
          aria-label={grabando ? 'Detener grabación' : 'Dictar respuesta'}
          onClick={() => void alternarMicrofono()}
          className={cn('rounded-full', grabando && 'animate-latido')}
        >
          {grabando ? <SquareIcon /> : <MicIcon />}
        </Button>
        <Button
          type="submit"
          size="icon"
          disabled={bloqueado || enviando || texto.trim().length === 0}
          aria-label="Enviar respuesta"
          className="rounded-full"
        >
          <SendIcon />
        </Button>
      </form>
      <div className="flex items-center justify-between gap-3">
        {metadata ? <EtiquetaProveedorIa metadata={metadata} /> : <span />}
        <Button
          type="button"
          variant="outline"
          disabled={bloqueado || !puedeTerminar}
          className="rounded-full"
          onClick={() =>
            onResultado({
              correcto: true,
              puntaje: 100,
              explicacion: `Llamada completada con ${intercambios} intercambios.`,
            })
          }
        >
          Colgar y terminar
        </Button>
      </div>
      {!puedeTerminar ? (
        <p className="text-center text-xs text-muted-foreground">
          Conversa al menos {minimo} veces para colgar.
        </p>
      ) : null}
    </div>
  )
}
