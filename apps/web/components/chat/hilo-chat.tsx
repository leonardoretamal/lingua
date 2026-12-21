'use client'

import { CHAT_LIMITES } from '@lingua/config'
import type { EsfuerzoChatLibre, ProveedorChatLibre } from '@lingua/types'
import { Button } from '@lingua/ui/components/button'
import { DialogoConfirmacion } from '@lingua/ui/components/dialogo-confirmacion'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { toast } from '@lingua/ui/components/toast'
import { MessageSquareIcon, Trash2Icon } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { ajustarEsfuerzoChatLibre } from '@/lib/chat-libre/catalogo'
import {
  ErrorChatLibreCliente,
  actualizarConversacionChat,
  compactarConversacionChat,
  contextoDeErrorChat,
  crearConversacionChat,
  cuotaDeErrorChat,
  eliminarConversacionChat,
  enviarMensajeChat,
  generarMasSugerenciasChat,
  motivoDeErrorChat,
  obtenerDetalleConversacionChat,
} from '@/lib/chat-libre/cliente'
import {
  TOKENS_POR_MENSAJE,
  estimarTokensTexto,
  recalcularContextoVentana,
} from '@/lib/chat-libre/contexto-ventana'
import type {
  ContextoAprendizajeChatLibre,
  ContextoVentanaChatLibre,
  ConversacionChatLibre,
  CuotaChatLibre,
  MensajeChatLibre,
  PreferenciasChatLibre,
  SugerenciasChatLibre,
} from '@/lib/chat-libre/esquemas'

import { AvisoContextoLleno } from './aviso-contexto-lleno'
import { BurbujaMensaje } from './burbuja-mensaje'
import { CompositorChat } from './compositor-chat'
import { IndicadorContexto } from './indicador-contexto'
import { IndicadorCuota } from './indicador-cuota'
import { SelectorProveedorEsfuerzo } from './selector-proveedor-esfuerzo'
import { SugerenciasChat } from './sugerencias-chat'

interface PropsHiloChat {
  conversacionInicial: ConversacionChatLibre
  mensajesIniciales: MensajeChatLibre[]
  siguienteCursorInicial: string | null
  cuotaInicial: CuotaChatLibre
  contextoInicial: ContextoVentanaChatLibre
  sugerenciasIniciales: SugerenciasChatLibre
  preferenciasIniciales: PreferenciasChatLibre
  proveedoresDisponibles: ProveedorChatLibre[]
  contextoAprendizaje: ContextoAprendizajeChatLibre
}

interface EnvioPendiente {
  contenido: string
  claveIdempotencia: string
  estado: 'enviando' | 'error'
  error?: string
}

interface AvisoContexto {
  contexto: ContextoVentanaChatLibre
  motivo?: string | null
}

function mensajePendienteDeEnvio(pendiente: EnvioPendiente): MensajeChatLibre {
  return {
    id: pendiente.claveIdempotencia,
    rol: 'usuario',
    contenido: pendiente.contenido,
    bloques: [],
    metadata: null,
    proveedor: null,
    modelo: null,
    esfuerzo: null,
    latenciaMs: null,
    tokensEntrada: null,
    tokensSalida: null,
    creadoEn: new Date().toISOString(),
  }
}

export function HiloChat({
  conversacionInicial,
  mensajesIniciales,
  siguienteCursorInicial,
  cuotaInicial,
  contextoInicial,
  sugerenciasIniciales,
  preferenciasIniciales,
  proveedoresDisponibles,
  contextoAprendizaje,
}: PropsHiloChat) {
  const router = useRouter()
  const [conversacion, setConversacion] = useState(conversacionInicial)
  const [mensajes, setMensajes] = useState(mensajesIniciales)
  const [cursor, setCursor] = useState(siguienteCursorInicial)
  const [cuota, setCuota] = useState(cuotaInicial)
  const [contexto, setContexto] = useState(contextoInicial)
  const [sugerencias, setSugerencias] = useState(sugerenciasIniciales)
  const proveedorInicial =
    conversacionInicial.proveedor && proveedoresDisponibles.includes(conversacionInicial.proveedor)
      ? conversacionInicial.proveedor
      : preferenciasIniciales.proveedor &&
          proveedoresDisponibles.includes(preferenciasIniciales.proveedor)
        ? preferenciasIniciales.proveedor
        : (proveedoresDisponibles[0] ?? conversacionInicial.proveedor ?? 'nvidia')
  const [proveedor, setProveedor] = useState<ProveedorChatLibre>(proveedorInicial)
  const [esfuerzo, setEsfuerzo] = useState<EsfuerzoChatLibre>(
    ajustarEsfuerzoChatLibre(
      proveedorInicial,
      conversacionInicial.esfuerzo ?? preferenciasIniciales.esfuerzo,
    ),
  )
  const [texto, setTexto] = useState('')
  const [pendiente, setPendiente] = useState<EnvioPendiente | null>(null)
  const [avisoServidor, setAvisoServidor] = useState<AvisoContexto | null>(null)
  const [cargandoAnteriores, setCargandoAnteriores] = useState(false)
  const [errorAnteriores, setErrorAnteriores] = useState<string | null>(null)
  const [compactando, setCompactando] = useState(false)
  const [creandoNueva, setCreandoNueva] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const [cargandoMasIdeas, setCargandoMasIdeas] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const finRef = useRef<HTMLDivElement>(null)
  const ultimaSeleccionRef = useRef({ proveedor: proveedorInicial, esfuerzo })
  const envioEnCursoRef = useRef(false)

  const ultimoMensajeId = mensajes[mensajes.length - 1]?.id

  useEffect(() => {
    finRef.current?.scrollIntoView({ block: 'end' })
  }, [ultimoMensajeId, pendiente?.estado])

  const resumenHasta = conversacion.resumenHasta
  const mensajesActivos = resumenHasta
    ? mensajes.filter((mensaje) => mensaje.creadoEn > resumenHasta)
    : mensajes
  const textoLimpio = texto.trim()
  const tokensNuevo =
    textoLimpio.length > 0 ? estimarTokensTexto(textoLimpio) + TOKENS_POR_MENSAJE : 0
  const excedeHistorial = mensajesActivos.length >= CHAT_LIMITES.maxMensajesEnviadosAlModelo
  const excedeTokens = tokensNuevo > contexto.restante
  const avisoLocal: AvisoContexto | null =
    textoLimpio.length > 0 && (excedeHistorial || excedeTokens)
      ? { contexto, motivo: excedeHistorial ? 'historial' : 'tokens' }
      : null
  const avisoContexto = avisoServidor ?? avisoLocal
  const enviando = pendiente?.estado === 'enviando'
  const sinProveedor = proveedoresDisponibles.length === 0
  const sinCupo = cuota.restantes <= 0
  const compositorDeshabilitado =
    pendiente !== null || compactando || creandoNueva || sinProveedor || sinCupo
  const motivoDeshabilitado = sinCupo
    ? 'Sin cupo hoy'
    : sinProveedor
      ? 'Sin proveedor de IA configurado'
      : pendiente?.estado === 'error'
        ? 'Reintenta o descarta tu mensaje pendiente'
        : undefined

  function cambiarSeleccion(nuevoProveedor: ProveedorChatLibre, nuevoEsfuerzo: EsfuerzoChatLibre) {
    const esfuerzoAjustado = ajustarEsfuerzoChatLibre(nuevoProveedor, nuevoEsfuerzo)
    const anterior = { proveedor, esfuerzo }
    ultimaSeleccionRef.current = { proveedor: nuevoProveedor, esfuerzo: esfuerzoAjustado }
    setProveedor(nuevoProveedor)
    setEsfuerzo(esfuerzoAjustado)
    setAvisoServidor(null)
    setContexto((actual) => recalcularContextoVentana(actual, nuevoProveedor, esfuerzoAjustado))

    void (async () => {
      try {
        const respuesta = await actualizarConversacionChat(conversacion.id, {
          proveedor: nuevoProveedor,
          esfuerzo: esfuerzoAjustado,
        })

        if (
          ultimaSeleccionRef.current.proveedor === nuevoProveedor &&
          ultimaSeleccionRef.current.esfuerzo === esfuerzoAjustado
        ) {
          setConversacion(respuesta.conversacion)
          setContexto(respuesta.contexto)
        }
      } catch (excepcion) {
        if (
          ultimaSeleccionRef.current.proveedor === nuevoProveedor &&
          ultimaSeleccionRef.current.esfuerzo === esfuerzoAjustado
        ) {
          ultimaSeleccionRef.current = anterior
          setProveedor(anterior.proveedor)
          setEsfuerzo(anterior.esfuerzo)
          setContexto((actual) =>
            recalcularContextoVentana(actual, anterior.proveedor, anterior.esfuerzo),
          )
          toast.add({
            title: 'No se pudo guardar el proveedor elegido',
            description:
              excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
            type: 'error',
          })
        }
      }
    })()
  }

  async function cargarAnteriores() {
    if (!cursor || cargandoAnteriores) {
      return
    }

    setCargandoAnteriores(true)
    setErrorAnteriores(null)

    try {
      const pagina = await obtenerDetalleConversacionChat(conversacion.id, cursor)
      setMensajes((actuales) => {
        const ids = new Set(actuales.map((mensaje) => mensaje.id))
        return [...pagina.mensajes.filter((mensaje) => !ids.has(mensaje.id)), ...actuales]
      })
      setCursor(pagina.siguienteCursor)
      setConversacion(pagina.conversacion)
      setCuota(pagina.cuota)
      setContexto(pagina.contexto)
      setSugerencias(pagina.sugerencias)
    } catch (excepcion) {
      setErrorAnteriores(
        excepcion instanceof Error
          ? excepcion.message
          : 'No se pudieron cargar los mensajes anteriores.',
      )
    } finally {
      setCargandoAnteriores(false)
    }
  }

  async function ejecutarEnvio(contenido: string, claveIdempotencia: string) {
    if (envioEnCursoRef.current) {
      return
    }

    const limpio = contenido.trim()

    if (limpio.length === 0 || limpio.length > CHAT_LIMITES.maxCaracteresMensaje) {
      return
    }

    if (cuota.restantes <= 0) {
      toast.add({
        title: 'Sin cupo por hoy',
        description: 'Vuelve después del reinicio de tu cuota diaria.',
        type: 'warning',
      })
      return
    }

    const tokensDelMensaje = estimarTokensTexto(limpio) + TOKENS_POR_MENSAJE
    const excedeHistorialActual = mensajesActivos.length >= CHAT_LIMITES.maxMensajesEnviadosAlModelo
    const excedeTokensActual = tokensDelMensaje > contexto.restante

    if (excedeHistorialActual || excedeTokensActual) {
      setAvisoServidor({
        contexto,
        motivo: excedeHistorialActual ? 'historial' : 'tokens',
      })
      return
    }

    envioEnCursoRef.current = true
    setPendiente({ contenido: limpio, claveIdempotencia, estado: 'enviando' })

    try {
      const respuesta = await enviarMensajeChat(conversacion.id, {
        contenido: limpio,
        proveedor,
        esfuerzo,
        claveIdempotencia,
      })
      setMensajes((actuales) => {
        const ids = new Set(actuales.map((mensaje) => mensaje.id))
        const nuevos = [respuesta.mensajeUsuario, respuesta.mensajeAsistente].filter(
          (mensaje) => !ids.has(mensaje.id),
        )
        return [...actuales, ...nuevos]
      })
      setConversacion(respuesta.conversacion)
      setCuota(respuesta.cuota)
      setContexto(respuesta.contexto)
      setPendiente(null)
      setAvisoServidor(null)
      setTexto('')
    } catch (excepcion) {
      if (excepcion instanceof ErrorChatLibreCliente) {
        if (excepcion.codigo === 'CONTEXTO_LLENO') {
          const contextoError = contextoDeErrorChat(excepcion)
          const motivo = motivoDeErrorChat(excepcion)

          if (contextoError) {
            setContexto(contextoError)
          }

          setAvisoServidor({ contexto: contextoError ?? contexto, motivo })
          setPendiente(null)
          setTexto(limpio)
          return
        }

        if (excepcion.codigo === 'CUOTA_AGOTADA') {
          const cuotaError = cuotaDeErrorChat(excepcion)

          if (cuotaError) {
            setCuota(cuotaError)
          }

          setPendiente(null)
          setTexto(limpio)
          toast.add({
            title: 'Sin cupo por hoy',
            description: excepcion.message,
            type: 'warning',
          })
          return
        }
      }

      setPendiente({
        contenido: limpio,
        claveIdempotencia,
        estado: 'error',
        error:
          excepcion instanceof Error
            ? excepcion.message
            : 'No se pudo enviar el mensaje. Intenta de nuevo.',
      })
    } finally {
      envioEnCursoRef.current = false
    }
  }

  function enviar() {
    if (envioEnCursoRef.current || pendiente || compactando || creandoNueva) {
      return
    }

    const limpio = texto.trim()

    if (limpio.length === 0) {
      return
    }

    const claveIdempotencia = crypto.randomUUID()
    void ejecutarEnvio(limpio, claveIdempotencia)
  }

  async function compactar() {
    if (compactando || cuota.restantes <= 0) {
      return
    }

    setCompactando(true)

    try {
      const respuesta = await compactarConversacionChat(conversacion.id, { proveedor, esfuerzo })
      setConversacion(respuesta.conversacion)
      setCuota(respuesta.cuota)
      setContexto(respuesta.contexto)
      setAvisoServidor(null)
      toast.add({
        title: 'Conversación compactada',
        description: 'El resumen ya está listo. Puedes seguir escribiendo en este chat.',
        type: 'success',
      })
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo compactar',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setCompactando(false)
    }
  }

  async function iniciarNueva() {
    if (creandoNueva) {
      return
    }

    setCreandoNueva(true)

    try {
      const respuesta = await crearConversacionChat({ proveedor, esfuerzo })
      router.push(`/chat/${respuesta.conversacion.id}`)
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo iniciar la conversación',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setCreandoNueva(false)
    }
  }

  async function masIdeas() {
    if (cargandoMasIdeas || cuota.restantes <= 0) {
      return
    }

    setCargandoMasIdeas(true)

    try {
      const respuesta = await generarMasSugerenciasChat({
        proveedor,
        esfuerzo,
        conversacionId: conversacion.id,
      })
      setSugerencias((actuales) => ({ ...actuales, sugerencias: respuesta.sugerencias }))
      setCuota(respuesta.cuota)
      toast.add({ title: 'Nuevas ideas listas', type: 'success' })
    } catch (excepcion) {
      if (excepcion instanceof ErrorChatLibreCliente && excepcion.codigo === 'CUOTA_AGOTADA') {
        const cuotaError = cuotaDeErrorChat(excepcion)

        if (cuotaError) {
          setCuota(cuotaError)
        }
      }

      toast.add({
        title: 'No se pudieron generar más ideas',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setCargandoMasIdeas(false)
    }
  }

  async function borrarConversacion() {
    if (borrando) {
      return
    }

    setBorrando(true)

    try {
      await eliminarConversacionChat(conversacion.id)
      toast.add({ title: 'Conversación borrada', type: 'success' })
      router.push('/chat')
      router.refresh()
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo borrar la conversación',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setBorrando(false)
    }
  }

  const puedeMasIdeas = cuota.restantes > 0 && !sinProveedor

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs font-semibold tracking-wide text-primary uppercase">
            Chat con IA
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight break-words sm:text-3xl">
            {conversacion.titulo}
          </h1>
          <p className="text-xs text-muted-foreground">
            Contexto: {contextoAprendizaje.nivelCefr} · {contextoAprendizaje.unidadTitulo} ·{' '}
            {contextoAprendizaje.leccionTitulo}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 rounded-xl"
            nativeButton={false}
            render={<Link href="/chat" />}
          >
            Mis conversaciones
          </Button>
          <DialogoConfirmacion
            disparador={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 rounded-xl text-muted-foreground"
                aria-label="Borrar conversación"
                disabled={borrando}
              >
                <Trash2Icon aria-hidden="true" />
              </Button>
            }
            titulo="Borrar conversación"
            descripcion={`Se borrará "${conversacion.titulo}" de tu lista. El historial dejará de mostrarse en Lingua.`}
            textoConfirmar="Borrar"
            textoCancelar="Cancelar"
            onConfirmar={() => void borrarConversacion()}
            cargando={borrando}
          />
        </div>
      </header>

      <IndicadorCuota cuota={cuota} />

      <SelectorProveedorEsfuerzo
        proveedoresDisponibles={proveedoresDisponibles}
        proveedor={proveedor}
        esfuerzo={esfuerzo}
        onCambiar={cambiarSeleccion}
        deshabilitado={pendiente !== null || compactando || creandoNueva}
        idPrefijo="chat-hilo"
      />

      <IndicadorContexto contexto={contexto} />

      <section
        aria-label="Conversación"
        className="flex flex-col gap-3 rounded-2xl border border-border bg-background p-3 sm:p-4"
      >
        {cursor ? (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 self-center rounded-xl"
            disabled={cargandoAnteriores}
            onClick={() => void cargarAnteriores()}
          >
            {cargandoAnteriores ? 'Cargando...' : 'Cargar mensajes anteriores'}
          </Button>
        ) : null}
        {errorAnteriores ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-foreground"
          >
            <p>{errorAnteriores}</p>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 rounded-xl"
              onClick={() => void cargarAnteriores()}
            >
              Reintentar
            </Button>
          </div>
        ) : null}

        {mensajes.length === 0 && !pendiente ? (
          <EstadoVacio
            titulo="Empieza la conversación"
            descripcion="Escribe una pregunta sobre coreano o sobre Lingua, o elige una idea de abajo."
            icono={<MessageSquareIcon aria-hidden="true" />}
          />
        ) : null}

        <div className="flex flex-col gap-3" aria-live="polite">
          {mensajes.map((mensaje) => (
            <BurbujaMensaje key={mensaje.id} mensaje={mensaje} />
          ))}
          {pendiente ? (
            <BurbujaMensaje
              mensaje={mensajePendienteDeEnvio(pendiente)}
              pendiente={pendiente.estado === 'enviando'}
              error={pendiente.estado === 'error' ? pendiente.error : undefined}
              onReintentar={() =>
                void ejecutarEnvio(pendiente.contenido, pendiente.claveIdempotencia)
              }
              onDescartar={() => setPendiente(null)}
              deshabilitadoReintento={compactando}
            />
          ) : null}
          <div ref={finRef} />
        </div>
      </section>

      {avisoContexto ? (
        <AvisoContextoLleno
          contexto={avisoContexto.contexto}
          motivo={avisoContexto.motivo}
          onCompactar={() => void compactar()}
          compactando={compactando}
          puedeCompactar={cuota.restantes > 0 && !sinProveedor}
          onIniciarNueva={() => void iniciarNueva()}
          creandoNueva={creandoNueva}
        />
      ) : null}

      <section
        aria-label="Escribir mensaje"
        className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4"
      >
        <SugerenciasChat
          sugerencias={sugerencias.sugerencias}
          onElegir={(sugerencia) => {
            setTexto(sugerencia)
            inputRef.current?.focus()
          }}
          onMasIdeas={() => void masIdeas()}
          cargandoMas={cargandoMasIdeas}
          puedeMasIdeas={puedeMasIdeas}
          motivoSinMasIdeas={
            sinCupo
              ? 'No te quedan mensajes hoy para generar más ideas.'
              : sinProveedor
                ? 'No hay proveedor de IA configurado.'
                : undefined
          }
          deshabilitado={pendiente !== null || compactando || creandoNueva}
        />
        <CompositorChat
          valor={texto}
          onCambiar={setTexto}
          onEnviar={enviar}
          enviando={enviando}
          deshabilitado={compositorDeshabilitado}
          placeholder={sugerencias.placeholder}
          maxCaracteres={CHAT_LIMITES.maxCaracteresMensaje}
          inputRef={inputRef}
          motivoDeshabilitado={motivoDeshabilitado}
        />
      </section>
    </div>
  )
}
