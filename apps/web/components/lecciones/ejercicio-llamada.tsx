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
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { Input } from '@lingua/ui/components/input'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import { SendIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import {
  AvisoEscuchaLlamada,
  AvisoSinVozCoreana,
  AvatarLlamada,
  BotonColgar,
  ControlesLlamada,
  ErrorMicrofonoLlamada,
  IndicadorFaseLlamada,
  PanelTranscripcion,
  PantallaIntroLlamada,
  SubtitulosLlamada,
  formatearDuracion,
  useTemporizadorLlamada,
} from '@/components/llamada/pantalla-llamada'
import { useTranscripcion } from '@/hooks/use-transcripcion'
import { solicitarConversacion } from '@/lib/ia/cliente'
import type { FaseLlamada } from '@/lib/llamada-fase'
import {
  MAX_INTERCAMBIOS_LLAMADA,
  MIN_INTERCAMBIOS_LLAMADA,
  textoTranscripcionLlamada,
} from '@/lib/llamada-leccion'
import {
  RESPALDO_LOCUCION_LLAMADA_MS,
  debeAbrirMicrofono,
  elegirVozCoreana,
  registrarIntentoVoz,
} from '@/lib/llamada-sesion'

interface PropsEjercicioLlamada {
  payload: PayloadLlamada
  nivel: NivelCEFR
  contexto?: ContextoLlamada | null
  encabezado?: string
  bloqueado: boolean
  onResultado: (resultado: ResultadoEjercicio) => void
  onIniciar?: () => void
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
  onIniciar,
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
  const [iniciada, setIniciada] = useState(false)
  const [microfonoPausado, setMicrofonoPausado] = useState(false)
  const [avisoVoz, setAvisoVoz] = useState<string | null>(null)
  const [destacarTexto, setDestacarTexto] = useState(false)
  const [sinVozCoreana, setSinVozCoreana] = useState(false)
  const [voces, setVoces] = useState<SpeechSynthesisVoice[]>([])
  const [cancelada, setCancelada] = useState(false)
  const cierreAutomaticoRef = useRef(false)
  const hablandoRef = useRef(false)
  const respaldoRef = useRef<number | null>(null)
  const formularioRef = useRef<HTMLFormElement>(null)
  const fallosVozRef = useRef(0)
  const { estado, iniciar, cancelar } = useTranscripcion({
    silencioMs: 1000,
    onAutoDetener: (textoReconocido) => {
      registrarResultadoVoz(textoReconocido)

      if (textoReconocido && textoReconocido.trim().length > 0) {
        void enviar(textoReconocido)
      }
    },
  })
  const habladosRef = useRef<Set<string>>(new Set())

  const intercambios = mensajes.filter((mensaje) => mensaje.rol === 'usuario').length
  const minimo = Math.max(payload.minimoIntercambios ?? MIN_INTERCAMBIOS_LLAMADA, 1)
  const puedeTerminar = intercambios >= minimo
  const topeAlcanzado = intercambios >= MAX_INTERCAMBIOS_LLAMADA
  const grabando = estado === 'grabando'
  const transcribiendo = estado === 'transcribiendo'
  const segundos = useTemporizadorLlamada(iniciada && !terminada && !cancelada)
  const ultimoIa = [...mensajes].reverse().find((mensaje) => mensaje.rol === 'asistente') ?? null
  const fase: FaseLlamada = hablando
    ? 'hablando'
    : enviando || transcribiendo
      ? 'pensando'
      : 'escuchando'
  const controlesDeshabilitados = bloqueado || terminada || cancelada
  const textoDeshabilitado = bloqueado || enviando || terminada || cancelada || topeAlcanzado

  const finalizarLocucion = useCallback(() => {
    if (respaldoRef.current !== null) {
      window.clearTimeout(respaldoRef.current)
      respaldoRef.current = null
    }

    hablandoRef.current = false
    setHablando(false)
  }, [])

  const enfocarTexto = useCallback(() => {
    formularioRef.current?.querySelector('input')?.focus()
  }, [])

  function registrarResultadoVoz(textoReconocido: string | null) {
    const resultado = registrarIntentoVoz(fallosVozRef.current, textoReconocido)
    fallosVozRef.current = resultado.fallos
    setDestacarTexto(resultado.destacarTexto)
    setAvisoVoz(resultado.aviso)

    if (resultado.pausarMicrofono) {
      setMicrofonoPausado(true)
      enfocarTexto()
    }
  }

  useEffect(() => {
    function cargarVoces() {
      setVoces(window.speechSynthesis?.getVoices() ?? [])
    }

    cargarVoces()
    window.speechSynthesis?.addEventListener('voiceschanged', cargarVoces)

    return () => {
      window.speechSynthesis?.removeEventListener('voiceschanged', cargarVoces)
    }
  }, [])

  // La IA habla sola con la voz del navegador: cada respuesta nueva se
  // reproduce al llegar y se cancela la anterior para que nunca suenen dos
  // voces a la vez. Mientras habla no se escucha, así no hay eco. Al
  // desmontar se corta el audio pendiente y la grabación abierta.
  useEffect(() => {
    return () => {
      if (respaldoRef.current !== null) {
        window.clearTimeout(respaldoRef.current)
      }

      window.speechSynthesis?.cancel()
    }
  }, [])

  useEffect(() => {
    return () => {
      cancelar()
    }
  }, [cancelar])

  useEffect(() => {
    if (!altavoz) {
      window.speechSynthesis?.cancel()
      finalizarLocucion()
    }
  }, [altavoz, finalizarLocucion])

  useEffect(() => {
    const ultimo = mensajes[mensajes.length - 1]

    if (!iniciada || !ultimo || ultimo.rol !== 'asistente' || habladosRef.current.has(ultimo.id)) {
      return
    }

    if (!altavoz) {
      return
    }

    if (!('speechSynthesis' in window)) {
      setSinVozCoreana(true)
      finalizarLocucion()
      return
    }

    const sintesis = window.speechSynthesis
    const disponibles = sintesis.getVoices()
    const lista = disponibles.length > 0 ? disponibles : voces
    const vozCoreana = elegirVozCoreana(lista)

    if (!vozCoreana) {
      setSinVozCoreana(true)
      finalizarLocucion()
      return
    }

    setSinVozCoreana(false)
    habladosRef.current.add(ultimo.id)
    cancelar()
    sintesis.cancel()
    const locucion = new SpeechSynthesisUtterance(ultimo.coreano)
    locucion.voice = vozCoreana
    locucion.lang = vozCoreana.lang
    locucion.onend = finalizarLocucion
    locucion.onerror = finalizarLocucion
    hablandoRef.current = true
    setHablando(true)
    respaldoRef.current = window.setTimeout(() => {
      sintesis.cancel()
      finalizarLocucion()
    }, RESPALDO_LOCUCION_LLAMADA_MS)
    sintesis.speak(locucion)
  }, [mensajes, altavoz, iniciada, voces, cancelar, finalizarLocucion])

  // Micrófono abierto: mientras la llamada sigue y nadie habla ni piensa, se
  // escucha solo. La auto-detención por silencio (1 s tras detectar habla, con
  // tope de 15 s) corta y envía sin tocar nada. El resto de la app sigue con
  // el valor por defecto de 2,5 s.
  useEffect(() => {
    if (hablandoRef.current) {
      return
    }

    const debeAbrir = debeAbrirMicrofono({
      iniciada,
      bloqueada: bloqueado,
      terminada,
      cancelada,
      silenciada: silenciado,
      errorMicrofono,
      microfonoPausado,
      hablando,
      enviando,
      grabando,
      transcribiendo,
    })

    if (!debeAbrir) {
      return
    }

    let activo = true

    void iniciar().then((ok) => {
      if (activo && !ok) {
        setErrorMicrofono(true)
        enfocarTexto()
      }
    })

    return () => {
      activo = false
    }
  }, [
    iniciada,
    bloqueado,
    terminada,
    cancelada,
    silenciado,
    errorMicrofono,
    microfonoPausado,
    hablando,
    enviando,
    grabando,
    transcribiendo,
    iniciar,
    enfocarTexto,
  ])

  async function enviar(textoDirecto?: string) {
    const limpio = (textoDirecto ?? texto).trim()

    if (!limpio || enviando || bloqueado || terminada || cancelada || topeAlcanzado) {
      return
    }

    cancelar()
    window.speechSynthesis?.cancel()
    finalizarLocucion()
    fallosVozRef.current = 0
    setDestacarTexto(false)
    setAvisoVoz(null)
    setMicrofonoPausado(false)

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
      finalizarLocucion()
    } else {
      setErrorMicrofono(false)
    }
  }

  function volverAEscuchar() {
    setErrorMicrofono(false)
    setMicrofonoPausado(false)
    fallosVozRef.current = 0
    setDestacarTexto(false)
    setAvisoVoz(null)
  }

  function iniciarLlamada() {
    if (bloqueado || iniciada) {
      return
    }

    setIniciada(true)
    onIniciar?.()
  }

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

  function colgar() {
    if (bloqueado || terminada || cancelada) {
      return
    }

    // Colgar antes del mínimo cancela sin registrar resultado: no hay XP ni
    // progreso. Desde el mínimo se cierra con el resultado normal.
    if (!puedeTerminar) {
      cancelar()
      window.speechSynthesis?.cancel()
      finalizarLocucion()
      setCancelada(true)
      return
    }

    cancelar()
    window.speechSynthesis?.cancel()
    finalizarLocucion()
    setTerminada(true)
  }

  // Al llegar al tope la llamada se cierra sola. El ref evita cerrarla dos
  // veces con el modo estricto.
  useEffect(() => {
    if (topeAlcanzado && !terminada && !cancelada && !cierreAutomaticoRef.current) {
      cierreAutomaticoRef.current = true
      colgar()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topeAlcanzado, terminada, cancelada])

  function reintentar() {
    cierreAutomaticoRef.current = false
    cancelar()
    window.speechSynthesis?.cancel()
    finalizarLocucion()
    habladosRef.current.clear()
    fallosVozRef.current = 0
    setMensajes([{ id: 'apertura', rol: 'asistente', ...payload.apertura }])
    setTexto('')
    setTranscripcionPropia(null)
    setTerminada(false)
    setCancelada(false)
    setErrorMicrofono(false)
    setMicrofonoPausado(false)
    setDestacarTexto(false)
    setAvisoVoz(null)
    setSinVozCoreana(false)
    setIniciada(false)
  }

  // La llamada no arranca sola: el gesto de empezar desbloquea el audio en
  // móvil y evita abrir el micrófono antes de tiempo.
  if (!iniciada) {
    return (
      <PantallaIntroLlamada
        encabezado={encabezado}
        tema={payload.tema}
        unidadTitulo={contexto?.unidadTitulo}
        leccionTitulo={contexto?.leccionTitulo}
        altavoz={altavoz}
        deshabilitado={bloqueado}
        onCambiarAltavoz={setAltavoz}
        onEmpezar={iniciarLlamada}
      />
    )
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
      {!terminada && !cancelada ? (
        <IndicadorFaseLlamada fase={fase} silenciado={silenciado} />
      ) : null}
      <SubtitulosLlamada
        mensajeIa={ultimoIa}
        transcripcionPropia={transcripcionPropia}
        fase={fase}
      />
      {sinVozCoreana && !terminada && !cancelada ? <AvisoSinVozCoreana /> : null}
      {errorMicrofono && !terminada && !cancelada ? (
        <ErrorMicrofonoLlamada onReintentar={volverAEscuchar} />
      ) : null}
      {avisoVoz && !terminada && !cancelada ? (
        <AvisoEscuchaLlamada
          mensaje={avisoVoz}
          microfonoPausado={microfonoPausado}
          onVolverAEscuchar={volverAEscuchar}
        />
      ) : null}
      {terminada ? (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-center">
          <p className="font-display text-lg leading-tight font-semibold tracking-tight">
            Llamada terminada
          </p>
          <p className="text-sm text-muted-foreground">
            Completaste {intercambios} intercambios. ¡Buen trabajo!
          </p>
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
            <ol className="flex max-h-72 flex-col gap-3 overflow-y-auto rounded-xl border border-border bg-card p-4 text-left">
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
          <Button
            className="rounded-full px-6"
            onClick={() =>
              onResultado({
                correcto: true,
                puntaje: 100,
                explicacion: `Llamada completada con ${intercambios} intercambios.`,
              })
            }
          >
            Continuar lección
          </Button>
        </div>
      ) : cancelada ? (
        <div
          role="status"
          className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 text-center"
        >
          <p className="font-display text-lg leading-tight font-semibold tracking-tight">
            Llamada cancelada
          </p>
          <p className="text-sm text-muted-foreground">
            Colgaste antes de los {minimo} intercambios mínimos: no se guardó nada.
          </p>
          <Button className="rounded-full" onClick={reintentar}>
            Llamar de nuevo
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <form
            ref={formularioRef}
            className="flex flex-col gap-2"
            onSubmit={(evento) => {
              evento.preventDefault()
              void enviar()
            }}
          >
            <label
              htmlFor="respuesta-llamada"
              className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase"
            >
              Escribe tu respuesta
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="respuesta-llamada"
                value={texto}
                disabled={textoDeshabilitado}
                placeholder="Escribe tu respuesta"
                aria-label="Tu respuesta escrita"
                aria-describedby={avisoVoz ? 'aviso-voz-llamada' : undefined}
                onChange={(evento) => setTexto(evento.target.value)}
                className={cn(
                  'h-11 rounded-full border-border/60 px-4',
                  (destacarTexto || errorMicrofono) && 'ring-2 ring-ring',
                )}
              />
              <Button
                type="submit"
                disabled={textoDeshabilitado || texto.trim().length === 0}
                aria-label="Enviar respuesta escrita"
                className="h-11 shrink-0 rounded-full px-4"
              >
                <SendIcon aria-hidden="true" />
                Enviar
              </Button>
            </div>
            {avisoVoz ? (
              <span id="aviso-voz-llamada" className="sr-only">
                {avisoVoz}
              </span>
            ) : null}
          </form>
          <ControlesLlamada
            silenciado={silenciado}
            altavoz={altavoz}
            deshabilitado={controlesDeshabilitados}
            onCambiarSilenciado={cambiarSilenciado}
            onCambiarAltavoz={setAltavoz}
          />
          <BotonColgar
            etiqueta={puedeTerminar ? 'Colgar y terminar' : 'Colgar'}
            deshabilitado={bloqueado || terminada}
            onClick={colgar}
          />
          {!puedeTerminar && !terminada ? (
            <p className="text-center text-xs text-muted-foreground">
              Si cuelgas ahora, la llamada se cancela sin guardar nada. Conversa al menos {minimo}{' '}
              veces para terminar.
            </p>
          ) : null}
        </div>
      )}
      <PanelTranscripcion mensajes={mensajes} />
    </div>
  )
}
