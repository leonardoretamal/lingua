'use client'

import type {
  MensajeConversacion,
  MetadataProveedorIa,
  NivelCEFR,
  PayloadConversacion,
  ResultadoEjercicio,
} from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { Input } from '@lingua/ui/components/input'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import { LoaderCircleIcon, MicIcon, SendIcon, SquareIcon } from 'lucide-react'
import { useState } from 'react'

import { EtiquetaMotorTranscripcion } from '@/components/audio/etiqueta-motor-transcripcion'
import { PreparacionVoz, TranscripcionEnVivo } from '@/components/audio/transcripcion-en-vivo'
import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import { useTranscripcion } from '@/hooks/use-transcripcion'
import { MAX_INTERCAMBIOS_CONVERSACION, limiteIntercambiosConversacion } from '@/lib/chat-leccion'
import { solicitarConversacion } from '@/lib/ia/cliente'
import { romanizar, tieneHangul } from '@/lib/voz/romanizacion'

interface PropsEjercicioConversacion {
  payload: PayloadConversacion
  nivel: NivelCEFR
  bloqueado: boolean
  onResultado: (resultado: ResultadoEjercicio) => void
  tituloLeccion?: string
  unidadTitulo?: string
}

interface MensajeVista {
  id: string
  rol: 'usuario' | 'asistente'
  coreano: string
  romanizacion?: string
  traduccion?: string
  correccion?: string
}

export function EjercicioConversacion({
  payload,
  nivel,
  bloqueado,
  onResultado,
  tituloLeccion,
  unidadTitulo,
}: PropsEjercicioConversacion) {
  const [mensajes, setMensajes] = useState<MensajeVista[]>([
    { id: 'apertura', rol: 'asistente', ...payload.apertura },
  ])
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [metadata, setMetadata] = useState<MetadataProveedorIa | null>(null)
  const { estado, progreso, enVivo, motor, iniciar, detener } = useTranscripcion()

  const intercambios = mensajes.filter((mensaje) => mensaje.rol === 'usuario').length
  // El contenido puede traer un minimo viejo (6 en algunas lecciones), pero la
  // interfaz nunca pide mas de 3 respuestas.
  const minimo = limiteIntercambiosConversacion(payload.minimoIntercambios)
  const puedeTerminar = intercambios >= minimo
  const topeAlcanzado = intercambios >= MAX_INTERCAMBIOS_CONVERSACION
  const grabando = estado === 'grabando'
  const transcribiendo = estado === 'transcribiendo'
  const cargando = estado === 'cargando'

  async function enviar() {
    const limpio = texto.trim()

    if (!limpio || enviando || bloqueado || topeAlcanzado) {
      return
    }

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
        tituloLeccion,
        unidadTitulo,
      })
      setMetadata(respuesta.metadata)
      setMensajes((actual) => [
        ...actual,
        { id: crypto.randomUUID(), rol: 'asistente', ...respuesta.mensaje },
      ])
    } catch (excepcion) {
      // Si la IA falla, el turno no cuenta: se retira el mensaje y se devuelve
      // el texto para que la persona pueda reintentarlo sin quedar en el tope.
      setMensajes(mensajes)
      setTexto(limpio)
      toast.add({
        title: 'No se pudo continuar la conversación',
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
      <div className="flex flex-col gap-1 text-center">
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          Conversación libre
        </p>
        <p className="font-display text-xl leading-tight font-semibold tracking-tight">
          {payload.tema}
        </p>
        {payload.situacion ? (
          <p className="text-sm text-muted-foreground">{payload.situacion}</p>
        ) : null}
      </div>
      <div className="flex justify-center">
        <EtiquetaMotorTranscripcion motor={motor} cargando={cargando} progreso={progreso} />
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
                ) : mensaje.rol === 'usuario' && tieneHangul(mensaje.coreano) ? (
                  <span className="text-xs text-muted-foreground">
                    {romanizar(mensaje.coreano)}
                  </span>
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
            Pensando...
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
          disabled={bloqueado || enviando || topeAlcanzado}
          placeholder={
            topeAlcanzado
              ? 'Termina la conversación para continuar'
              : 'Escribe o dicta tu respuesta'
          }
          aria-label="Tu respuesta"
          onChange={(evento) => setTexto(evento.target.value)}
          className="h-11 rounded-full border-border/60 px-4"
        />
        <Button
          type="button"
          variant={grabando ? 'destructive' : 'outline'}
          size="icon"
          disabled={bloqueado || enviando || topeAlcanzado || transcribiendo || cargando}
          aria-busy={transcribiendo || cargando}
          aria-label={
            grabando
              ? 'Detener grabación'
              : cargando
                ? 'Preparando el reconocimiento'
                : 'Dictar respuesta'
          }
          onClick={() => void alternarMicrofono()}
          className={cn('rounded-full', grabando && 'animate-latido')}
        >
          {transcribiendo || cargando ? (
            <LoaderCircleIcon
              className="motion-safe:animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : grabando ? (
            <SquareIcon />
          ) : (
            <MicIcon />
          )}
        </Button>
        <Button
          type="submit"
          size="icon"
          disabled={bloqueado || enviando || topeAlcanzado || texto.trim().length === 0}
          aria-label="Enviar respuesta"
          className="rounded-full"
        >
          <SendIcon />
        </Button>
      </form>
      <PreparacionVoz estado={estado} progreso={progreso} />
      {enVivo && (grabando || transcribiendo) ? (
        <TranscripcionEnVivo texto={enVivo} etiqueta="Lo que estás diciendo" />
      ) : null}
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
              explicacion: `Conversación completada con ${intercambios} intercambios.`,
            })
          }
        >
          Terminar conversación
        </Button>
      </div>
      {!puedeTerminar ? (
        <p className="text-center text-xs text-muted-foreground">
          Responde al menos {minimo} veces para terminar la conversación.
        </p>
      ) : null}
    </div>
  )
}
