'use client'

import type {
  MensajeConversacion,
  MetadataProveedorIa,
  ResultadoChatIa,
  SugerenciaConversacion,
} from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { EstadoCarga } from '@lingua/ui/components/estado-carga'
import { EstadoError } from '@lingua/ui/components/estado-error'
import { Input } from '@lingua/ui/components/input'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import { CircleCheckIcon, CircleXIcon, LoaderCircleIcon, SendIcon } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import {
  construirContextoChat,
  contarIntercambiosChat,
  historialParaChat,
  limitesChat,
} from '@/lib/chat-leccion'
import { evaluarChat, iniciarChat, responderChat } from '@/lib/ia/cliente'
import type { LeccionCompleta } from '@/lib/lecciones'
import { guardarProgresoChat } from '@/lib/progreso-cliente'
import type { ResumenProgreso } from '@/lib/progreso-esquemas'

interface MensajeVista extends MensajeConversacion {
  id: string
  correccion?: string
  sugerencias?: SugerenciaConversacion[]
}

interface PropsModoChat {
  leccion: LeccionCompleta
  onSalir?: () => void
}

export function ModoChat({ leccion, onSalir }: PropsModoChat) {
  const contexto = useMemo(() => construirContextoChat(leccion), [leccion])
  const [mensajes, setMensajes] = useState<MensajeVista[]>([])
  const [texto, setTexto] = useState('')
  const [iniciando, setIniciando] = useState(true)
  const [errorInicio, setErrorInicio] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [evaluando, setEvaluando] = useState(false)
  const [veredicto, setVeredicto] = useState<ResultadoChatIa | null>(null)
  const [metadata, setMetadata] = useState<MetadataProveedorIa | null>(null)
  const [resumen, setResumen] = useState<ResumenProgreso | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState(false)
  const finRef = useRef<HTMLDivElement>(null)

  const limites = limitesChat(leccion.nivelCefr)
  const intercambios = contarIntercambiosChat(mensajes)
  const puedeEvaluar = intercambios >= limites.min && !veredicto
  const topeAlcanzado = intercambios >= limites.max
  const ultimoAsistente =
    [...mensajes].reverse().find((mensaje) => mensaje.rol === 'asistente') ?? null
  // Si el proveedor no devuelve sugerencias, las frases conocidas sirven de
  // respaldo sin traduccion.
  const sugerencias: SugerenciaConversacion[] =
    ultimoAsistente?.sugerencias && ultimoAsistente.sugerencias.length > 0
      ? ultimoAsistente.sugerencias.slice(0, 3)
      : (contexto.frases ?? []).slice(0, 3).map((coreano) => ({ coreano, traduccion: '' }))
  const mostrarSugerencias = !veredicto && !topeAlcanzado && sugerencias.length > 0

  useEffect(() => {
    let cancelado = false

    async function abrir() {
      setIniciando(true)
      setErrorInicio(false)

      try {
        const respuesta = await iniciarChat(contexto)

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
          title: 'No se pudo iniciar el chat',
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
    }
  }, [contexto])

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [mensajes, enviando])

  async function enviar() {
    const limpio = texto.trim()

    if (!limpio || enviando || veredicto || topeAlcanzado) {
      return
    }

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
      const respuesta = await responderChat(contexto, historialParaChat(siguientes))
      setMetadata(respuesta.metadata)
      setMensajes((actual) => [
        ...actual,
        { id: crypto.randomUUID(), rol: 'asistente', ...respuesta.mensaje },
      ])
    } catch (excepcion) {
      setMensajes(mensajes)
      setTexto(limpio)
      toast.add({
        title: 'No se pudo continuar el chat',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setEnviando(false)
    }
  }

  async function pedirVeredicto() {
    if (!puedeEvaluar || evaluando) {
      return
    }

    setEvaluando(true)

    try {
      const respuesta = await evaluarChat(contexto, historialParaChat(mensajes))
      setMetadata(respuesta.metadata)
      setVeredicto(respuesta.resultado)

      if (respuesta.resultado.aprobado) {
        await guardarCierre(respuesta.resultado.puntaje)
      }
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo evaluar el chat',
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
      const guardado = await guardarProgresoChat(leccion.slug, puntaje)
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
        title: 'Se aprobó el chat, pero no se pudo guardar tu progreso',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setGuardando(false)
    }
  }

  function repetir() {
    setMensajes([])
    setTexto('')
    setVeredicto(null)
    setMetadata(null)
    setResumen(null)
    setErrorGuardado(false)
    setErrorInicio(false)
    setIniciando(true)

    void iniciarChat(contexto)
      .then((respuesta) => {
        setMetadata(respuesta.metadata)
        setMensajes([{ id: 'apertura', rol: 'asistente', ...respuesta.mensaje }])
      })
      .catch((excepcion: unknown) => {
        setErrorInicio(true)
        toast.add({
          title: 'No se pudo iniciar el chat',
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
        <EstadoCarga titulo="Preparando el chat de la lección" />
      </div>
    )
  }

  if (errorInicio && mensajes.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 py-6">
        <EstadoError
          titulo="No se pudo iniciar el chat"
          descripcion="Revisa tu conexión e inténtalo de nuevo."
          onReintentar={repetir}
        />
        {onSalir ? (
          <Button variant="outline" className="self-center rounded-full" onClick={onSalir}>
            Volver a los ejercicios
          </Button>
        ) : (
          <Button
            variant="outline"
            className="self-center rounded-full"
            nativeButton={false}
            render={<Link href="/panel" />}
          >
            Volver al panel
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <div className="flex flex-col gap-1 text-center">
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">Modo chat</p>
        <p className="font-display text-xl leading-tight font-semibold tracking-tight">
          {leccion.titulo}
        </p>
        <p className="text-sm text-muted-foreground">
          Responde en coreano {limites.min} o {limites.max} veces y la IA evalúa si apruebas la
          lección.
        </p>
      </div>
      <div className="flex items-center justify-center gap-2">
        <Badge variant="periwinkle">
          {Math.min(intercambios, limites.max)} de {limites.max} mensajes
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
            Escribiendo...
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
                  {veredicto.aprobado ? 'Chat aprobado' : 'Chat reprobado'}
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
              Repetir chat
            </Button>
            {onSalir ? (
              <Button variant="ghost" className="rounded-full" onClick={onSalir}>
                Volver a los ejercicios
              </Button>
            ) : (
              <Button
                variant="ghost"
                className="rounded-full"
                nativeButton={false}
                render={<Link href="/panel" />}
              >
                Volver al panel
              </Button>
            )}
          </div>
          {guardando ? <EstadoCarga titulo="Guardando tu progreso" /> : null}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {mostrarSugerencias ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-muted-foreground">Ideas para responder</p>
              <div className="flex flex-wrap gap-2">
                {sugerencias.map((sugerencia, indice) => (
                  <Button
                    key={`${sugerencia.coreano}-${indice}`}
                    type="button"
                    variant="outline"
                    disabled={enviando || evaluando}
                    className="h-auto min-h-11 max-w-full justify-start rounded-xl px-3 py-2 text-left whitespace-normal"
                    onClick={() => setTexto(sugerencia.coreano)}
                  >
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-sans text-sm font-medium">{sugerencia.coreano}</span>
                      {sugerencia.traduccion ? (
                        <span className="text-xs font-normal text-muted-foreground">
                          {sugerencia.traduccion}
                        </span>
                      ) : null}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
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
                  ? `Ya tienes ${limites.max} mensajes. Pide tu veredicto.`
                  : 'Responde en coreano'
              }
              aria-label="Tu respuesta en coreano"
              onChange={(evento) => setTexto(evento.target.value)}
              className="h-11 rounded-full border-border/60 px-4"
            />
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
        </div>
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
            {evaluando ? 'Evaluando...' : 'Terminar y pedir veredicto'}
          </Button>
          {!puedeEvaluar ? (
            <p className="text-center text-xs text-muted-foreground">
              Responde al menos {limites.min} veces para pedir el veredicto.
            </p>
          ) : null}
          <p className="text-center text-xs text-muted-foreground">
            Si sales antes del veredicto, el chat queda cancelado y no se guarda progreso.
          </p>
        </div>
      ) : null}
    </div>
  )
}
