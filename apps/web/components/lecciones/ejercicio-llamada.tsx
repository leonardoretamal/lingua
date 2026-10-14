'use client'

import type {
  ContextoLlamada,
  MensajeConversacion,
  MetadataProveedorIa,
  NivelCEFR,
  PayloadLlamada,
  ResultadoEjercicio,
} from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import { Input } from '@lingua/ui/components/input'
import { toast } from '@lingua/ui/components/toast'
import { SendIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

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
import { solicitarConversacion } from '@/lib/ia/cliente'
import type { FaseLlamada } from '@/lib/llamada-fase'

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
  const [transcripcionPropia, setTranscripcionPropia] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [hablando, setHablando] = useState(false)
  const [terminada, setTerminada] = useState(false)
  const [metadata, setMetadata] = useState<MetadataProveedorIa | null>(null)
  const [silenciado, setSilenciado] = useState(false)
  const [altavoz, setAltavoz] = useState(true)
  const [errorMicrofono, setErrorMicrofono] = useState(false)
  const { estado, iniciar, cancelar } = useTranscripcion({
    onAutoDetener: (texto) => {
      if (texto) {
        void enviar(texto)
      }
    },
  })
  const habladosRef = useRef<Set<string>>(new Set())

  const intercambios = mensajes.filter((mensaje) => mensaje.rol === 'usuario').length
  const minimo = payload.minimoIntercambios ?? 4
  const puedeTerminar = intercambios >= minimo
  const grabando = estado === 'grabando'
  const transcribiendo = estado === 'transcribiendo'
  const segundos = useTemporizadorLlamada(!terminada)
  const ultimoIa = [...mensajes].reverse().find((mensaje) => mensaje.rol === 'asistente') ?? null
  const fase: FaseLlamada = hablando
    ? 'hablando'
    : enviando || transcribiendo
      ? 'pensando'
      : 'escuchando'
  const controlesDeshabilitados = bloqueado || terminada
  const textoDeshabilitado = bloqueado || enviando || terminada

  // La IA habla sola con la voz del navegador: cada respuesta nueva se
  // reproduce al llegar y se cancela la anterior para que nunca suenen dos
  // voces a la vez. Mientras habla no se escucha, así no hay eco. Al
  // desmontar se corta el audio pendiente y la grabación abierta.
  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel()
    }
  }, [])

  useEffect(() => {
    return () => {
      cancelar()
    }
  }, [cancelar])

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

  // Micrófono abierto: mientras la llamada sigue y nadie habla ni piensa, se
  // escucha solo. La auto-detención por silencio (2,5 s tras detectar habla,
  // con tope de 15 s) corta y envía sin tocar nada.
  useEffect(() => {
    if (
      bloqueado ||
      terminada ||
      silenciado ||
      errorMicrofono ||
      hablando ||
      enviando ||
      grabando ||
      transcribiendo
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
    bloqueado,
    terminada,
    silenciado,
    errorMicrofono,
    hablando,
    enviando,
    grabando,
    transcribiendo,
  ])

  async function enviar(textoDirecto?: string) {
    const limpio = (textoDirecto ?? texto).trim()

    if (!limpio || enviando || bloqueado || terminada) {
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
    setTranscripcionPropia(limpio)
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

  function colgar() {
    if (bloqueado || !puedeTerminar || terminada) {
      return
    }

    cancelar()
    window.speechSynthesis?.cancel()
    setHablando(false)
    setTerminada(true)
    onResultado({
      correcto: true,
      puntaje: 100,
      explicacion: `Llamada completada con ${intercambios} intercambios.`,
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <AvatarLlamada estado={hablando ? 'hablando' : 'reposo'} />
        <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          {encabezado}
        </p>
        <p className="font-display text-xl leading-tight font-semibold tracking-tight">
          {payload.tema}
        </p>
        {contexto ? (
          <p className="text-xs text-muted-foreground">
            {contexto.unidadTitulo} · {contexto.leccionTitulo}
          </p>
        ) : null}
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
          {intercambios} de {minimo} mensajes
        </Badge>
        {metadata ? <EtiquetaProveedorIa metadata={metadata} /> : null}
      </div>
      {!terminada ? <IndicadorFaseLlamada fase={fase} silenciado={silenciado} /> : null}
      <SubtitulosLlamada
        mensajeIa={ultimoIa}
        transcripcionPropia={transcripcionPropia}
        fase={fase}
      />
      {errorMicrofono && !terminada ? (
        <ErrorMicrofonoLlamada onReintentar={reintentarMicrofono} />
      ) : null}
      <div className="flex flex-col gap-3">
        <ControlesLlamada
          silenciado={silenciado}
          altavoz={altavoz}
          deshabilitado={controlesDeshabilitados}
          onCambiarSilenciado={cambiarSilenciado}
          onCambiarAltavoz={setAltavoz}
        />
        <BotonColgar etiqueta="Colgar y terminar" deshabilitado={!puedeTerminar} onClick={colgar} />
        {!puedeTerminar ? (
          <p className="text-center text-xs text-muted-foreground">
            Conversa al menos {minimo} veces para colgar.
          </p>
        ) : null}
      </div>
      <PanelTranscripcion mensajes={mensajes} />
      <details className="rounded-xl border border-border bg-card px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">Escribir en su lugar</summary>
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
            placeholder="Escribe tu respuesta"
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
    </div>
  )
}
