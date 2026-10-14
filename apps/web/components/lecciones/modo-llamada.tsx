'use client'

import type { MensajeConversacion, MetadataProveedorIa, ResultadoLlamadaIa } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { EstadoCarga } from '@lingua/ui/components/estado-carga'
import { EstadoError } from '@lingua/ui/components/estado-error'
import { Input } from '@lingua/ui/components/input'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import {
  CircleCheckIcon,
  CircleXIcon,
  LoaderCircleIcon,
  MicIcon,
  PhoneIcon,
  SendIcon,
  SquareIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import { useTranscripcion } from '@/hooks/use-transcripcion'
import { evaluarLlamada, iniciarLlamada, responderLlamada } from '@/lib/ia/cliente'
import type { LeccionCompleta } from '@/lib/lecciones'
import {
  MAX_INTERCAMBIOS_LLAMADA,
  MIN_INTERCAMBIOS_LLAMADA,
  construirContextoLlamadaLeccion,
  contarIntercambiosLlamada,
  historialParaLlamada,
} from '@/lib/llamada-leccion'
import { guardarProgresoLlamada } from '@/lib/progreso-cliente'
import type { ResumenProgreso } from '@/lib/progreso-esquemas'

interface MensajeVista extends MensajeConversacion {
  id: string
  correccion?: string
}

interface PropsModoLlamada {
  leccion: LeccionCompleta
}

export function ModoLlamada({ leccion }: PropsModoLlamada) {
  const contexto = useMemo(() => construirContextoLlamadaLeccion(leccion), [leccion])
  const [mensajes, setMensajes] = useState<MensajeVista[]>([])
  const [texto, setTexto] = useState('')
  const [iniciando, setIniciando] = useState(true)
  const [errorInicio, setErrorInicio] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [hablando, setHablando] = useState(false)
  const [evaluando, setEvaluando] = useState(false)
  const [veredicto, setVeredicto] = useState<ResultadoLlamadaIa | null>(null)
  const [metadata, setMetadata] = useState<MetadataProveedorIa | null>(null)
  const [resumen, setResumen] = useState<ResumenProgreso | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState(false)
  const { estado, iniciar, detener } = useTranscripcion()
  const habladosRef = useRef<Set<string>>(new Set())
  const finRef = useRef<HTMLDivElement>(null)

  const intercambios = contarIntercambiosLlamada(mensajes)
  const puedeEvaluar = intercambios >= MIN_INTERCAMBIOS_LLAMADA && !veredicto
  const topeAlcanzado = intercambios >= MAX_INTERCAMBIOS_LLAMADA
  const grabando = estado === 'grabando'

  useEffect(() => {
    let cancelado = false

    async function abrir() {
      setIniciando(true)
      setErrorInicio(false)

      try {
        const respuesta = await iniciarLlamada(contexto)

        if (cancelado) {
          return
        }

        setMetadata(respuesta.metadata)
        setMensajes([{ id: 'apertura', rol: 'asistente', ...respuesta.mensaje }])
      } catch (excepcion) {
        if (cancelado) {
          return
        }

        setErrorInicio(true)
        toast.add({
          title: 'No se pudo iniciar la llamada',
          description:
            excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
          type: 'error',
        })
      } finally {
        if (!cancelado) {
          setIniciando(false)
        }
      }
    }

    void abrir()

    return () => {
      cancelado = true
      window.speechSynthesis?.cancel()
    }
  }, [contexto])

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [mensajes, enviando])

  // La IA habla sola con la voz del navegador: cada respuesta nueva se
  // reproduce al llegar y se cancela la anterior para que nunca suenen dos
  // voces a la vez.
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

    if (!limpio || enviando || veredicto || topeAlcanzado) {
      return
    }

    window.speechSynthesis?.cancel()
    setHablando(false)
    const mensajeUsuario: MensajeVista = {
      id: crypto.randomUUID(),
      rol: 'usuario',
      coreano: limpio,
    }
    const siguientes = [...mensajes, mensajeUsuario]

    setMensajes(siguientes)
    setTexto('')
    setEnviando(true)

    try {
      const respuesta = await responderLlamada(contexto, historialParaLlamada(siguientes))
      setMetadata(respuesta.metadata)
      setMensajes((actual) => [
        ...actual,
        { id: crypto.randomUUID(), rol: 'asistente', ...respuesta.mensaje },
      ])
    } catch (excepcion) {
      setMensajes(mensajes)
      setTexto(limpio)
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

  async function pedirVeredicto() {
    if (!puedeEvaluar || evaluando) {
      return
    }

    setEvaluando(true)

    try {
      const respuesta = await evaluarLlamada(contexto, historialParaLlamada(mensajes))
      setMetadata(respuesta.metadata)
      setVeredicto(respuesta.resultado)

      if (respuesta.resultado.aprobado) {
        await guardarCierre(respuesta.resultado.puntaje)
      }
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo evaluar la llamada',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setEvaluando(false)
    }
  }

  async function guardarCierre(puntaje: number) {
    setGuardando(true)
    setErrorGuardado(false)

    try {
      const guardado = await guardarProgresoLlamada(leccion.slug, puntaje)
      setResumen(guardado)

      for (const logro of guardado.logros) {
        toast.add({
          title: `Logro desbloqueado: ${logro.nombre}`,
          description: logro.descripcion ?? undefined,
          type: 'success',
        })
      }
    } catch (excepcion) {
      setErrorGuardado(true)
      toast.add({
        title: 'Se aprobó la llamada, pero no se pudo guardar tu progreso',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setGuardando(false)
    }
  }

  function repetir() {
    habladosRef.current = new Set()
    window.speechSynthesis?.cancel()
    setHablando(false)
    setMensajes([])
    setTexto('')
    setVeredicto(null)
    setMetadata(null)
    setResumen(null)
    setErrorGuardado(false)
    setErrorInicio(false)
    setIniciando(true)

    void iniciarLlamada(contexto)
      .then((respuesta) => {
        setMetadata(respuesta.metadata)
        setMensajes([{ id: 'apertura', rol: 'asistente', ...respuesta.mensaje }])
      })
      .catch((excepcion: unknown) => {
        setErrorInicio(true)
        toast.add({
          title: 'No se pudo iniciar la llamada',
          description:
            excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
          type: 'error',
        })
      })
      .finally(() => {
        setIniciando(false)
      })
  }

  if (iniciando) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 py-6">
        <EstadoCarga titulo="Llamando..." />
      </div>
    )
  }

  if (errorInicio && mensajes.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 py-6">
        <EstadoError
          titulo="No se pudo iniciar la llamada"
          descripcion="Revisa tu conexión e inténtalo de nuevo."
          onReintentar={repetir}
        />
        <Button
          variant="outline"
          className="self-center rounded-full"
          nativeButton={false}
          render={<Link href="/panel" />}
        >
          Volver al panel
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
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
          Llamada con IA
        </p>
        <p className="font-display text-xl leading-tight font-semibold tracking-tight">
          {contexto.tema}
        </p>
        <p className="text-sm text-muted-foreground">
          Habla {MIN_INTERCAMBIOS_LLAMADA} o {MAX_INTERCAMBIOS_LLAMADA} veces y la IA evalúa si
          apruebas la lección.
        </p>
      </div>
      <div className="flex items-center justify-center gap-2">
        <Badge variant="periwinkle">
          {Math.min(intercambios, MAX_INTERCAMBIOS_LLAMADA)} de {MAX_INTERCAMBIOS_LLAMADA} mensajes
        </Badge>
        {metadata ? <EtiquetaProveedorIa metadata={metadata} /> : null}
      </div>
      <div className="flex max-h-[50dvh] flex-col gap-3 overflow-y-auto rounded-xl border border-border bg-card p-4">
        {mensajes.map((mensaje) => (
          <div
            key={mensaje.id}
            className={cn(
              'flex max-w-[85%] flex-col gap-1 rounded-2xl px-3.5 py-2.5 text-sm',
              mensaje.rol === 'usuario'
                ? 'self-end rounded-br-md bg-primary/12 ring-1 ring-primary/20'
                : 'self-start rounded-bl-md bg-background ring-1 ring-border/60',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-sans font-medium">{mensaje.coreano}</span>
                {mensaje.romanizacion ? (
                  <span className="text-xs text-muted-foreground">{mensaje.romanizacion}</span>
                ) : null}
                {mensaje.traduccion ? (
                  <span className="text-muted-foreground">{mensaje.traduccion}</span>
                ) : null}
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
          <div className="flex items-center gap-2 self-start rounded-2xl bg-background px-3.5 py-2.5 text-sm text-muted-foreground ring-1 ring-border/60">
            <LoaderCircleIcon className="size-4 animate-spin" aria-hidden="true" />
            La otra persona está hablando...
          </div>
        ) : null}
        <div ref={finRef} />
      </div>
      {veredicto ? (
        <div
          role="status"
          className={cn(
            'flex flex-col gap-3 rounded-xl border p-4 sm:p-5',
            veredicto.aprobado
              ? 'border-success/40 bg-success/10'
              : 'border-destructive/40 bg-destructive/10',
          )}
        >
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'grid size-11 shrink-0 place-items-center rounded-2xl [&_svg]:size-6',
                veredicto.aprobado
                  ? 'bg-success/15 text-success'
                  : 'bg-destructive/15 text-destructive',
              )}
              aria-hidden="true"
            >
              {veredicto.aprobado ? <CircleCheckIcon /> : <CircleXIcon />}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className={cn(
                    'font-display text-lg leading-tight font-semibold tracking-tight',
                    veredicto.aprobado ? 'text-success' : 'text-destructive',
                  )}
                >
                  {veredicto.aprobado ? 'Llamada aprobada' : 'Llamada reprobada'}
                </p>
                <Badge variant={veredicto.aprobado ? 'success' : 'outline'}>
                  Puntaje {veredicto.puntaje}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{veredicto.feedback}</p>
              {veredicto.resumen ? (
                <p className="text-xs text-muted-foreground">{veredicto.resumen}</p>
              ) : null}
            </div>
          </div>
          {veredicto.aprobado && resumen ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="gold">+{resumen.xpGanado} XP</Badge>
              <Badge variant="outline">
                {resumen.racha} {resumen.racha === 1 ? 'día' : 'días'} de racha
              </Badge>
              <Badge variant="outline">Nivel {resumen.nivel}</Badge>
            </div>
          ) : null}
          {errorGuardado ? (
            <EstadoError
              titulo="No se pudo guardar tu progreso"
              descripcion="Tu puntaje sigue aquí. Reintenta para registrarlo."
              onReintentar={() => void guardarCierre(veredicto.puntaje)}
            />
          ) : null}
          <div className="flex flex-wrap gap-2">
            {veredicto.aprobado && leccion.siguiente ? (
              <Button
                className="rounded-full px-6"
                nativeButton={false}
                render={<Link href={`/lecciones/${leccion.siguiente.slug}`} />}
              >
                Siguiente lección
              </Button>
            ) : null}
            <Button variant="outline" className="rounded-full" onClick={repetir}>
              Repetir llamada
            </Button>
            <Button
              variant="ghost"
              className="rounded-full"
              nativeButton={false}
              render={<Link href="/panel" />}
            >
              Volver al panel
            </Button>
          </div>
          {guardando ? <EstadoCarga titulo="Guardando tu progreso" /> : null}
        </div>
      ) : (
        <form
          className="flex items-center gap-2"
          onSubmit={(evento) => {
            evento.preventDefault()
            void enviar()
          }}
        >
          <Input
            value={texto}
            disabled={enviando || evaluando || topeAlcanzado}
            placeholder={
              topeAlcanzado
                ? 'Ya tienes 5 mensajes. Pide tu veredicto.'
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
            disabled={enviando || evaluando || topeAlcanzado}
            aria-label={grabando ? 'Detener grabación' : 'Dictar respuesta'}
            onClick={() => void alternarMicrofono()}
            className={cn('rounded-full', grabando && 'animate-latido')}
          >
            {grabando ? <SquareIcon /> : <MicIcon />}
          </Button>
          <Button
            type="submit"
            size="icon"
            disabled={enviando || evaluando || topeAlcanzado || texto.trim().length === 0}
            aria-label="Enviar respuesta"
            className="rounded-full"
          >
            <SendIcon />
          </Button>
        </form>
      )}
      {!veredicto ? (
        <div className="flex flex-col items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!puedeEvaluar || enviando || evaluando}
            className="rounded-full"
            onClick={() => void pedirVeredicto()}
          >
            {evaluando ? 'Evaluando...' : 'Colgar y pedir veredicto'}
          </Button>
          {!puedeEvaluar ? (
            <p className="text-center text-xs text-muted-foreground">
              Conversa al menos {MIN_INTERCAMBIOS_LLAMADA} veces para colgar.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
