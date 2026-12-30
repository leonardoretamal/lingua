'use client'

import type { MensajeConversacion, MetadataProveedorIa, ResultadoLlamadaIa } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { EstadoCarga } from '@lingua/ui/components/estado-carga'
import { EstadoError } from '@lingua/ui/components/estado-error'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import { CircleCheckIcon, CircleXIcon } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { EtiquetaMotorTranscripcion } from '@/components/audio/etiqueta-motor-transcripcion'
import { useSesionAudio } from '@/components/audio/sesion-audio'
import { PreparacionVoz } from '@/components/audio/transcripcion-en-vivo'
import { TuAudio } from '@/components/audio/tu-audio'
import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import {
  AvisoErrorTurno,
  AvisoEscuchaLlamada,
  AvisoSinVozCoreana,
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
import { debeMostrarPista } from '@/lib/conversacion-ayuda'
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
import {
  RESPALDO_LOCUCION_LLAMADA_MS,
  debeAbrirMicrofono,
  elegirVozCoreanaDe,
  registrarIntentoVoz,
} from '@/lib/llamada-sesion'
import { guardarProgresoLlamada } from '@/lib/progreso-cliente'
import type { ResumenProgreso } from '@/lib/progreso-esquemas'
import { reproducirTonoLlamada } from '@/lib/tono-llamada'
import { nombreArchivoRevision } from '@/lib/voz/revision-audio'
import { romanizar, tieneHangul } from '@/lib/voz/romanizacion'

interface MensajeVista extends MensajeConversacion {
  id: string
  correccion?: string
  pista?: string
}

interface PropsModoLlamada {
  leccion: LeccionCompleta
}

export function ModoLlamada({ leccion }: PropsModoLlamada) {
  const contexto = useMemo(() => construirContextoLlamadaLeccion(leccion), [leccion])
  const sesionAudio = useSesionAudio()
  const [mensajes, setMensajes] = useState<MensajeVista[]>([])
  const [transcripcionPropia, setTranscripcionPropia] = useState<string | null>(null)
  const [iniciando, setIniciando] = useState(true)
  const [errorInicio, setErrorInicio] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [hablando, setHablando] = useState(false)
  const [evaluando, setEvaluando] = useState(false)
  const [veredicto, setVeredicto] = useState<ResultadoLlamadaIa | null>(null)
  const [metadata, setMetadata] = useState<MetadataProveedorIa | null>(null)
  const [verificacion, setVerificacion] = useState<string | null>(null)
  const [resumen, setResumen] = useState<ResumenProgreso | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState(false)
  const [silenciado, setSilenciado] = useState(true)
  const [altavoz, setAltavoz] = useState(true)
  const [errorMicrofono, setErrorMicrofono] = useState(false)
  const [cancelada, setCancelada] = useState(false)
  const [microfonoPausado, setMicrofonoPausado] = useState(false)
  const [avisoVoz, setAvisoVoz] = useState<string | null>(null)
  const [sinVozCoreana, setSinVozCoreana] = useState(false)
  const [voces, setVoces] = useState<SpeechSynthesisVoice[]>([])
  const [errorTurno, setErrorTurno] = useState<{
    historial: MensajeConversacion[]
    texto: string
  } | null>(null)
  const [errorEvaluacion, setErrorEvaluacion] = useState(false)
  const cierreAutomaticoRef = useRef(false)
  const activandoMicrofonoRef = useRef(false)
  const hablandoRef = useRef(false)
  const respaldoRef = useRef<number | null>(null)
  const fallosVozRef = useRef(0)
  const { estado, progreso, enVivo, motor, iniciar, cancelar } = useTranscripcion({
    silencioMs: 1000,
    onAutoDetener: (texto) => {
      registrarResultadoVoz(texto)

      if (texto && texto.trim().length > 0) {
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
  const correcciones = mensajes.filter(
    (mensaje) => mensaje.rol === 'asistente' && (mensaje.correccion ?? '').trim().length > 0,
  ).length
  const pista = debeMostrarPista(correcciones) && ultimoIa?.pista ? ultimoIa.pista : null
  const deQueHablar =
    contexto.situacion?.trim() || contexto.tema.trim() || contexto.objetivo?.trim() || ''
  const fase: FaseLlamada =
    errorTurno || errorEvaluacion
      ? 'error'
      : hablando
        ? 'hablando'
        : enviando || transcribiendo
          ? 'pensando'
          : 'escuchando'

  const finalizarLocucion = useCallback(() => {
    if (respaldoRef.current !== null) {
      window.clearTimeout(respaldoRef.current)
      respaldoRef.current = null
    }

    hablandoRef.current = false
    setHablando(false)
  }, [])

  function registrarResultadoVoz(textoReconocido: string | null) {
    const resultado = registrarIntentoVoz(fallosVozRef.current, textoReconocido)
    fallosVozRef.current = resultado.fallos
    setAvisoVoz(resultado.aviso)

    if (resultado.pausarMicrofono) {
      setMicrofonoPausado(true)
    }
  }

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

  // Las voces del navegador pueden cargarse después del montaje. Se guardan
  // para elegir una voz coreana real y avisar si no existe.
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

  useEffect(() => {
    return () => {
      if (respaldoRef.current !== null) {
        window.clearTimeout(respaldoRef.current)
      }

      window.speechSynthesis?.cancel()
    }
  }, [])

  // La IA habla sola con la voz del navegador: cada respuesta nueva se
  // reproduce al llegar y se cancela la anterior para que nunca suenen dos
  // voces a la vez. Mientras habla no se escucha, así no hay eco. Si no hay
  // una voz coreana instalada se avisa en vez de hablar con otra voz.
  useEffect(() => {
    const ultimo = mensajes[mensajes.length - 1]

    if (!ultimo || ultimo.rol !== 'asistente' || habladosRef.current.has(ultimo.id)) {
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
    const vozCoreana = elegirVozCoreanaDe(sintesis.getVoices(), voces)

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
  }, [mensajes, altavoz, voces, cancelar, finalizarLocucion])

  useEffect(() => {
    if (!altavoz) {
      window.speechSynthesis?.cancel()
      finalizarLocucion()
    }
  }, [altavoz, finalizarLocucion])

  // Micrófono abierto: cuando la llamada está activa y nadie habla ni piensa,
  // se escucha solo. La auto-detención por silencio (1 s tras detectar habla,
  // con tope de 15 s) corta y envía sin tocar nada. El resto de la app sigue
  // con el valor por defecto de 2,5 s.
  useEffect(() => {
    if (hablandoRef.current) {
      return
    }

    const debeAbrir = debeAbrirMicrofono({
      iniciada: enLlamada,
      bloqueada: Boolean(veredicto) || cancelada || Boolean(errorTurno) || topeAlcanzado,
      terminada: Boolean(veredicto),
      cancelada,
      silenciada: silenciado,
      errorMicrofono,
      microfonoPausado,
      hablando,
      enviando,
      grabando,
      transcribiendo,
      evaluando,
    })

    if (!debeAbrir || activandoMicrofonoRef.current) {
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
    errorTurno,
    topeAlcanzado,
    silenciado,
    errorMicrofono,
    microfonoPausado,
    hablando,
    enviando,
    grabando,
    transcribiendo,
    evaluando,
  ])

  useEffect(() => {
    return () => {
      cancelar()
      window.speechSynthesis?.cancel()
    }
  }, [cancelar])

  async function enviar(transcripcion: string) {
    const limpio = transcripcion.trim()

    if (!limpio || enviando || veredicto || topeAlcanzado) {
      return
    }

    cancelar()
    window.speechSynthesis?.cancel()
    finalizarLocucion()
    setErrorTurno(null)
    setErrorEvaluacion(false)

    const mensajeUsuario: MensajeVista = {
      id: crypto.randomUUID(),
      rol: 'usuario',
      coreano: limpio,
    }
    const siguientes = [...mensajes, mensajeUsuario]
    const historial = historialParaLlamada(siguientes)

    setMensajes(siguientes)
    setTranscripcionPropia(limpio)
    setEnviando(true)

    try {
      const respuesta = await responderLlamada(contexto, historial)
      setMetadata(respuesta.metadata)
      setMensajes((actual) => [
        ...actual,
        { id: crypto.randomUUID(), rol: 'asistente', ...respuesta.mensaje },
      ])
      fallosVozRef.current = 0
      setAvisoVoz(null)
      setMicrofonoPausado(false)
    } catch (excepcion) {
      // El mensaje de la persona se conserva: el turno se puede reintentar sin
      // volver a hablar y la llamada no se cierra.
      setErrorTurno({ historial, texto: limpio })
      toast.add({
        title: 'No se pudo responder',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setEnviando(false)
    }
  }

  async function reintentarTurno() {
    if (!errorTurno || enviando || veredicto) {
      return
    }

    const { historial, texto } = errorTurno
    setErrorTurno(null)
    setEnviando(true)

    try {
      const respuesta = await responderLlamada(contexto, historial)
      setMetadata(respuesta.metadata)
      setMensajes((actual) => [
        ...actual,
        { id: crypto.randomUUID(), rol: 'asistente', ...respuesta.mensaje },
      ])
      setTranscripcionPropia(texto)
      fallosVozRef.current = 0
      setAvisoVoz(null)
      setMicrofonoPausado(false)
    } catch (excepcion) {
      setErrorTurno({ historial, texto })
      toast.add({
        title: 'No se pudo responder',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setEnviando(false)
    }
  }

  function volverAEscuchar() {
    setErrorMicrofono(false)
    setMicrofonoPausado(false)
    fallosVozRef.current = 0
    setAvisoVoz(null)
  }

  function cambiarSilenciado(siguiente: boolean) {
    setSilenciado(siguiente)

    if (siguiente) {
      cancelar()
      window.speechSynthesis?.cancel()
      finalizarLocucion()
      return
    }

    setErrorMicrofono(false)

    // El primer micrófono se abre dentro del gesto del toque. Si la IA está
    // hablando o la llamada aún no está lista, el efecto lo abre al quedar libre.
    const puedeAbrir = debeAbrirMicrofono({
      iniciada: enLlamada,
      bloqueada: Boolean(veredicto) || cancelada || Boolean(errorTurno) || topeAlcanzado,
      terminada: Boolean(veredicto),
      cancelada,
      silenciada: false,
      errorMicrofono: false,
      microfonoPausado,
      hablando: hablando || hablandoRef.current,
      enviando,
      grabando,
      transcribiendo,
      evaluando,
    })

    if (!puedeAbrir) {
      return
    }

    activandoMicrofonoRef.current = true
    void iniciar().then((ok) => {
      activandoMicrofonoRef.current = false

      if (!ok) {
        setErrorMicrofono(true)
      }
    })
  }

  async function pedirVeredicto() {
    if (!puedeEvaluar || evaluando || cancelada) {
      return
    }

    cancelar()
    window.speechSynthesis?.cancel()
    finalizarLocucion()
    setErrorEvaluacion(false)
    setEvaluando(true)

    try {
      const respuesta = await evaluarLlamada(contexto, historialParaLlamada(mensajes))
      setMetadata(respuesta.metadata)
      setVeredicto(respuesta.resultado)
      setVerificacion(respuesta.verificacion)

      if (respuesta.resultado.aprobado) {
        await guardarCierre(respuesta.verificacion)
      }
    } catch (excepcion) {
      // La llamada no se cierra: se puede reintentar la evaluacion.
      setErrorEvaluacion(true)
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
      finalizarLocucion()
      sesionAudio?.descartar()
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

  async function guardarCierre(verificacionId: string) {
    setGuardando(true)
    setErrorGuardado(false)

    try {
      const guardado = await guardarProgresoLlamada(leccion.slug, verificacionId)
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
    sesionAudio?.descartar()
    habladosRef.current = new Set()
    cierreAutomaticoRef.current = false
    fallosVozRef.current = 0
    cancelar()
    window.speechSynthesis?.cancel()
    finalizarLocucion()
    setMensajes([])
    setTranscripcionPropia(null)
    setVeredicto(null)
    setMetadata(null)
    setVerificacion(null)
    setResumen(null)
    setErrorGuardado(false)
    setErrorInicio(false)
    setErrorMicrofono(false)
    setErrorTurno(null)
    setErrorEvaluacion(false)
    setMicrofonoPausado(false)
    setAvisoVoz(null)
    setSinVozCoreana(false)
    setSilenciado(true)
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
        <EtiquetaMotorTranscripcion
          motor={motor}
          cargando={estado === 'cargando'}
          progreso={progreso}
        />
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
        <div className="flex justify-center">
          <EtiquetaMotorTranscripcion
            motor={motor}
            cargando={estado === 'cargando'}
            progreso={progreso}
          />
        </div>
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
        <EtiquetaMotorTranscripcion
          motor={motor}
          cargando={estado === 'cargando'}
          progreso={progreso}
        />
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
      {deQueHablar || contexto.objetivo ? (
        <div className="flex flex-col gap-1 rounded-xl border border-border bg-card px-4 py-3 text-left">
          <p className="text-xs font-semibold text-muted-foreground">De qué hablar</p>
          {deQueHablar ? <p className="text-sm break-words">{deQueHablar}</p> : null}
          {contexto.objetivo ? (
            <p className="text-xs text-muted-foreground break-words">
              Objetivo: {contexto.objetivo}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Badge variant="periwinkle">
          {Math.min(intercambios, limites.max)} de {limites.max} mensajes
        </Badge>
        {metadata ? <EtiquetaProveedorIa metadata={metadata} /> : null}
      </div>
      <div className="flex justify-center">
        <EtiquetaMotorTranscripcion
          motor={motor}
          cargando={estado === 'cargando'}
          progreso={progreso}
        />
      </div>
      {!veredicto ? <IndicadorFaseLlamada fase={fase} silenciado={silenciado} /> : null}
      <SubtitulosLlamada
        mensajeIa={ultimoIa}
        transcripcionPropia={transcripcionPropia}
        transcripcionEnVivo={enVivo}
        fase={fase}
        silenciado={silenciado}
        grabando={grabando}
        transcribiendo={transcribiendo}
      />
      {!veredicto ? <PreparacionVoz estado={estado} progreso={progreso} /> : null}
      {!veredicto && pista ? <p className="text-sm text-muted-foreground">Pista: {pista}</p> : null}
      {sinVozCoreana && !veredicto ? <AvisoSinVozCoreana /> : null}
      {avisoVoz && !veredicto ? (
        <AvisoEscuchaLlamada
          mensaje={avisoVoz}
          microfonoPausado={microfonoPausado}
          onVolverAEscuchar={volverAEscuchar}
        />
      ) : null}
      {errorTurno && !veredicto ? (
        <AvisoErrorTurno
          mensaje="No se pudo responder. Revisa tu conexión y reintenta el turno."
          onReintentar={() => void reintentarTurno()}
        />
      ) : null}
      {errorEvaluacion && !veredicto ? (
        <AvisoErrorTurno
          mensaje="No se pudo evaluar la llamada. Reintenta para cerrarla."
          onReintentar={() => void pedirVeredicto()}
        />
      ) : null}
      {errorMicrofono && !veredicto ? (
        <ErrorMicrofonoLlamada onReintentar={volverAEscuchar} />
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
              onReintentar={() => {
                if (verificacion) {
                  void guardarCierre(verificacion)
                }
              }}
            />
          ) : null}
          <TuAudio
            nombreArchivo={nombreArchivoRevision(`llamada-${leccion.slug}`)}
            className="max-w-none"
          />
          <div className="flex flex-wrap gap-2">
            {veredicto.aprobado && leccion.siguiente ? (
              <Button
                className="rounded-full px-6"
                nativeButton={false}
                render={<Link href={`/lecciones/${leccion.siguiente.slug}`} />}
                onClick={() => sesionAudio?.descartar()}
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
              onClick={() => sesionAudio?.descartar()}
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
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-sans font-medium">{mensaje.coreano}</span>
                      {mensaje.rol === 'usuario' && tieneHangul(mensaje.coreano) ? (
                        <span className="text-xs text-muted-foreground">
                          {romanizar(mensaje.coreano)}
                        </span>
                      ) : null}
                    </span>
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
        </>
      ) : null}
    </div>
  )
}
