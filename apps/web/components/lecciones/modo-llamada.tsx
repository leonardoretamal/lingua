'use client'

import type {
  MensajeConversacion,
  MetadataProveedorIa,
  ResultadoLlamadaIa,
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
import { CircleCheckIcon, CircleXIcon, SendIcon } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import {
  AvatarLlamada,
  BotonColgar,
  ControlesLlamada,
  ErrorMicrofonoLlamada,
  IndicadorFaseLlamada,
  PanelTranscripcion,
  SubtitulosLlamada,
  formatearDuracion,
  useTemporizadorLlamada,
} from '@/components/llamada/pantalla-llamada'
import { useTranscripcion } from '@/hooks/use-transcripcion'
import { evaluarLlamada, iniciarLlamada, responderLlamada } from '@/lib/ia/cliente'
import type { LeccionCompleta } from '@/lib/lecciones'
import {
  construirContextoLlamadaLeccion,
  contarIntercambiosLlamada,
  historialParaLlamada,
  limitesLlamada,
  textoTranscripcionLlamada,
} from '@/lib/llamada-leccion'
import type { FaseLlamada } from '@/lib/llamada-fase'
import { guardarProgresoLlamada } from '@/lib/progreso-cliente'
import type { ResumenProgreso } from '@/lib/progreso-esquemas'
import { reproducirTonoLlamada } from '@/lib/tono-llamada'

interface MensajeVista extends MensajeConversacion {
  id: string
  correccion?: string
  sugerencias?: SugerenciaConversacion[]
}

interface PropsModoLlamada {
  leccion: LeccionCompleta
}

export function ModoLlamada({ leccion }: PropsModoLlamada) {
  const contexto = useMemo(() => construirContextoLlamadaLeccion(leccion), [leccion])
  const [mensajes, setMensajes] = useState<MensajeVista[]>([])
  const [texto, setTexto] = useState('')
  const [transcripcionPropia, setTranscripcionPropia] = useState<string | null>(null)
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
  const [silenciado, setSilenciado] = useState(false)
  const [altavoz, setAltavoz] = useState(true)
  const [errorMicrofono, setErrorMicrofono] = useState(false)
  const [mostrarTexto, setMostrarTexto] = useState(false)
  const [cancelada, setCancelada] = useState(false)
  const cierreAutomaticoRef = useRef(false)
  const { estado, iniciar, cancelar } = useTranscripcion({
    silencioMs: 1000,
    onAutoDetener: (texto) => {
      if (texto) {
        void enviar(texto)
      }
    },
  })
  const habladosRef = useRef<Set<string>>(new Set())

  const limites = limitesLlamada(leccion.nivelCefr)
  const intercambios = contarIntercambiosLlamada(mensajes)
  const puedeEvaluar = intercambios >= limites.min && !veredicto
  const topeAlcanzado = intercambios >= limites.max
  const grabando = estado === 'grabando'
  const transcribiendo = estado === 'transcribiendo'
  const enLlamada = !iniciando && !errorInicio && !cancelada && mensajes.length > 0 && !veredicto
  const segundos = useTemporizadorLlamada(enLlamada)
  const ultimoIa = [...mensajes].reverse().find((mensaje) => mensaje.rol === 'asistente') ?? null
  const sugerenciasUltimo = ultimoIa?.sugerencias ?? []
  // Si el proveedor no devuelve sugerencias, las frases conocidas sirven de
  // respaldo sin traduccion.
  const sugerencias: SugerenciaConversacion[] =
    sugerenciasUltimo.length > 0
      ? sugerenciasUltimo.slice(0, 3)
      : (contexto.frases ?? []).slice(0, 3).map((coreano) => ({ coreano, traduccion: '' }))
  const mostrarSugerencias = !veredicto && !topeAlcanzado && !cancelada && sugerencias.length > 0
  const fase: FaseLlamada = hablando
    ? 'hablando'
    : enviando || transcribiendo
      ? 'pensando'
      : 'escuchando'
  const textoDeshabilitado = enviando || evaluando || topeAlcanzado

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

  // El tono de llamada suena mientras se prepara la conexion y se corta al
  // recibir el primer mensaje, al apagar el altavoz o al desmontar.
  useEffect(() => {
    if (!iniciando || !altavoz) {
      return
    }

    return reproducirTonoLlamada(true)
  }, [iniciando, altavoz])

  // La IA habla sola con la voz del navegador: cada respuesta nueva se
  // reproduce al llegar y se cancela la anterior para que nunca suenen dos
  // voces a la vez. Mientras habla no se escucha, así no hay eco.
  useEffect(() => {
    const ultimo = mensajes[mensajes.length - 1]

    if (!ultimo || ultimo.rol !== 'asistente' || habladosRef.current.has(ultimo.id)) {
      return
    }

    habladosRef.current.add(ultimo.id)

    if (!altavoz || !('speechSynthesis' in window)) {
      return
    }

    window.speechSynthesis.cancel()
    const locucion = new SpeechSynthesisUtterance(ultimo.coreano)
    locucion.lang = 'ko-KR'
    locucion.onend = () => setHablando(false)
    locucion.onerror = () => setHablando(false)
    setHablando(true)
    window.speechSynthesis.speak(locucion)
  }, [mensajes, altavoz])

  // Micrófono abierto: cuando la llamada está activa y nadie habla ni piensa,
  // se escucha solo. La auto-detención por silencio (1 s tras detectar habla,
  // con tope de 15 s) corta y envía sin tocar nada. El resto de la app sigue
  // con el valor por defecto de 2,5 s.
  useEffect(() => {
    if (
      !enLlamada ||
      veredicto ||
      cancelada ||
      silenciado ||
      errorMicrofono ||
      hablando ||
      enviando ||
      grabando ||
      transcribiendo ||
      topeAlcanzado
    ) {
      return
    }

    let activo = true

    void iniciar().then((ok) => {
      if (activo && !ok) {
        setErrorMicrofono(true)
      }
    })

    return () => {
      activo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    enLlamada,
    veredicto,
    cancelada,
    silenciado,
    errorMicrofono,
    hablando,
    enviando,
    grabando,
    transcribiendo,
    topeAlcanzado,
  ])

  useEffect(() => {
    return () => {
      cancelar()
      window.speechSynthesis?.cancel()
    }
  }, [cancelar])

  // Si el micrófono falla, la alternativa escrita queda a la vista sin que la
  // persona tenga que abrir el panel.
  useEffect(() => {
    if (errorMicrofono) {
      setMostrarTexto(true)
    }
  }, [errorMicrofono])

  async function enviar(textoDirecto?: string) {
    const limpio = (textoDirecto ?? texto).trim()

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
    setTranscripcionPropia(limpio)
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

  function cambiarSilenciado(siguiente: boolean) {
    setSilenciado(siguiente)

    if (siguiente) {
      cancelar()
      window.speechSynthesis?.cancel()
      setHablando(false)
    } else {
      setErrorMicrofono(false)
    }
  }

  function reintentarMicrofono() {
    setErrorMicrofono(false)
  }

  async function pedirVeredicto() {
    if (!puedeEvaluar || evaluando || cancelada) {
      return
    }

    cancelar()
    window.speechSynthesis?.cancel()
    setHablando(false)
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

  function colgar() {
    if (veredicto || cancelada || evaluando) {
      return
    }

    // Colgar antes del mínimo cancela la lección: sin veredicto, sin XP y sin
    // progreso. Desde el mínimo se pide el veredicto normal.
    if (!puedeEvaluar) {
      cancelar()
      window.speechSynthesis?.cancel()
      setHablando(false)
      setCancelada(true)
      return
    }

    void pedirVeredicto()
  }

  // La transcripción acumulada se ofrece al cierre junto al veredicto, para
  // releerla o copiarla entera al portapapeles.
  async function copiarTranscripcion() {
    const texto = textoTranscripcionLlamada(mensajes)

    try {
      await navigator.clipboard.writeText(texto)
      toast.add({
        title: 'Transcripción copiada',
        description: 'Ya puedes pegarla donde quieras para repasarla.',
        type: 'success',
      })
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo copiar la transcripción',
        description:
          excepcion instanceof Error ? excepcion.message : 'Inténtalo de nuevo en un momento.',
        type: 'error',
      })
    }
  }

  // Al llegar al tope la llamada se cierra sola con el veredicto. El ref evita
  // pedirlo dos veces con el modo estricto.
  useEffect(() => {
    const ultimo = mensajes[mensajes.length - 1]

    if (
      topeAlcanzado &&
      !veredicto &&
      !cancelada &&
      !enviando &&
      ultimo?.rol === 'asistente' &&
      !cierreAutomaticoRef.current
    ) {
      cierreAutomaticoRef.current = true
      void pedirVeredicto()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topeAlcanzado, veredicto, cancelada, enviando, mensajes])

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
    cierreAutomaticoRef.current = false
    cancelar()
    window.speechSynthesis?.cancel()
    setHablando(false)
    setMensajes([])
    setTexto('')
    setTranscripcionPropia(null)
    setVeredicto(null)
    setMetadata(null)
    setResumen(null)
    setErrorGuardado(false)
    setErrorInicio(false)
    setErrorMicrofono(false)
    setMostrarTexto(false)
    setCancelada(false)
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
      <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-4 py-10 text-center">
        <AvatarLlamada estado="llamando" />
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          Llamada con IA
        </p>
        <p className="font-display text-xl leading-tight font-semibold tracking-tight">
          {contexto.tema}
        </p>
        <p role="status" className="text-sm text-muted-foreground">
          Llamando…
        </p>
        <div className="w-full max-w-xs">
          <BotonColgar etiqueta="Colgar" href="/panel" />
        </div>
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

  if (cancelada) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-4 py-6 text-center">
        <span
          className="grid size-11 place-items-center rounded-2xl bg-muted text-muted-foreground [&_svg]:size-6"
          aria-hidden="true"
        >
          <CircleXIcon />
        </span>
        <div className="flex flex-col gap-1">
          <p className="font-display text-lg leading-tight font-semibold tracking-tight">
            Llamada cancelada
          </p>
          <p className="text-sm text-muted-foreground">
            Colgaste antes de los {limites.min} intercambios mínimos: no hay veredicto, ni XP, ni
            progreso guardado.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button className="rounded-full px-6" onClick={repetir}>
            Llamar de nuevo
          </Button>
          <Button
            variant="outline"
            className="rounded-full"
            nativeButton={false}
            render={<Link href="/panel" />}
          >
            Volver al panel
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <AvatarLlamada estado={hablando ? 'hablando' : 'reposo'} />
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          Llamada con IA
        </p>
        <p className="font-display text-xl leading-tight font-semibold tracking-tight">
          {contexto.tema}
        </p>
        <p
          role="timer"
          aria-label={`Duración de la llamada: ${formatearDuracion(segundos)}`}
          className="font-sans text-lg font-semibold tabular-nums"
        >
          {formatearDuracion(segundos)}
        </p>
      </div>
      <div className="flex items-center justify-center gap-2">
        <Badge variant="periwinkle">
          {Math.min(intercambios, limites.max)} de {limites.max} mensajes
        </Badge>
        {metadata ? <EtiquetaProveedorIa metadata={metadata} /> : null}
      </div>
      {!veredicto ? <IndicadorFaseLlamada fase={fase} silenciado={silenciado} /> : null}
      <SubtitulosLlamada
        mensajeIa={ultimoIa}
        transcripcionPropia={transcripcionPropia}
        fase={fase}
      />
      {mostrarSugerencias ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">Ideas para responder</p>
          <div className="flex flex-wrap gap-2">
            {sugerencias.map((sugerencia, indice) => (
              <Button
                key={`${sugerencia.coreano}-${indice}`}
                type="button"
                variant="outline"
                disabled={evaluando || enviando}
                className="h-auto min-h-11 max-w-full justify-start rounded-xl px-3 py-2 text-left whitespace-normal"
                onClick={() => {
                  setTexto(sugerencia.coreano)
                  setMostrarTexto(true)
                }}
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
      {errorMicrofono && !veredicto ? (
        <ErrorMicrofonoLlamada onReintentar={reintentarMicrofono} />
      ) : null}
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
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                Transcripción de la llamada
              </p>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => void copiarTranscripcion()}
              >
                Copiar transcripción
              </Button>
            </div>
            <ol className="flex max-h-72 flex-col gap-3 overflow-y-auto rounded-xl border border-border bg-card p-4">
              {mensajes.map((mensaje) => (
                <li key={mensaje.id} className="flex flex-col gap-0.5 text-sm">
                  <span className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                    {mensaje.rol === 'asistente' ? 'La otra persona' : 'Tú'}
                  </span>
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-sans font-medium">{mensaje.coreano}</span>
                    {mensaje.rol === 'asistente' ? (
                      <BotonAudio texto={mensaje.coreano} etiqueta="Reproducir turno" />
                    ) : null}
                  </span>
                  {mensaje.traduccion ? (
                    <span className="text-muted-foreground">{mensaje.traduccion}</span>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <ControlesLlamada
            silenciado={silenciado}
            altavoz={altavoz}
            deshabilitado={evaluando}
            onCambiarSilenciado={cambiarSilenciado}
            onCambiarAltavoz={setAltavoz}
          />
          <BotonColgar
            etiqueta={puedeEvaluar ? 'Colgar y pedir veredicto' : 'Colgar'}
            cargando={evaluando}
            onClick={colgar}
          />
          {!puedeEvaluar ? (
            <p className="text-center text-xs text-muted-foreground">
              Si cuelgas ahora, la llamada se cancela sin veredicto ni XP. Conversa al menos{' '}
              {limites.min} veces para evaluarla.
            </p>
          ) : null}
        </div>
      )}
      {!veredicto ? (
        <>
          <PanelTranscripcion mensajes={mensajes} />
          {errorMicrofono || mostrarTexto ? (
            <details
              open={mostrarTexto}
              onToggle={(evento) => setMostrarTexto(evento.currentTarget.open)}
              className="rounded-xl border border-border bg-card px-4 py-3"
            >
              <summary className="min-h-11 cursor-pointer text-sm font-medium">
                Alternativa sin micrófono: escribir en su lugar
              </summary>
              <form
                className="mt-3 flex items-center gap-2"
                onSubmit={(evento) => {
                  evento.preventDefault()
                  void enviar()
                }}
              >
                <Input
                  value={texto}
                  disabled={textoDeshabilitado}
                  placeholder={
                    topeAlcanzado
                      ? `Ya tienes ${limites.max} mensajes. Pide tu veredicto.`
                      : 'Escribe tu respuesta'
                  }
                  aria-label="Tu respuesta escrita"
                  onChange={(evento) => setTexto(evento.target.value)}
                  className="h-11 rounded-full border-border/60 px-4"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={textoDeshabilitado || texto.trim().length === 0}
                  aria-label="Enviar respuesta escrita"
                  className="rounded-full"
                >
                  <SendIcon />
                </Button>
              </form>
            </details>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
