'use client'

import {
  FASE_POR_TIPO,
  NOMBRES_FASE,
  UMBRAL_APROBACION_LECCION,
  UMBRAL_APROBACION_PRUEBA_NIVEL,
} from '@lingua/config'
import { ETIQUETAS_INTENCION } from '@lingua/types'
import type {
  IntencionLeccion,
  MetadataProveedorIa,
  ResultadoCorreccionIa,
  ResultadoDiagnosticoIa,
  ResultadoEjercicio,
  ResultadoTestIa,
  ValorEjercicio,
} from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { DialogoConfirmacion } from '@lingua/ui/components/dialogo-confirmacion'
import { EstadoCarga } from '@lingua/ui/components/estado-carga'
import { EstadoError } from '@lingua/ui/components/estado-error'
import { AnilloProgreso } from '@lingua/ui/components/anillo-progreso'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import {
  BookOpenIcon,
  CircleCheckIcon,
  CircleXIcon,
  LightbulbIcon,
  MessageSquareWarningIcon,
  SkipForwardIcon,
  Volume2Icon,
  VolumeXIcon,
  XIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { HintEjercicio } from '@lingua/ui/components/hint-ejercicio'
import { ProveedorSesionAudio, useSesionAudio } from '@/components/audio/sesion-audio'
import { TuAudio } from '@/components/audio/tu-audio'
import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import { esLeccionChat } from '@/lib/chat-leccion'
import {
  corregirEjercicio,
  corregirTextoGuiado,
  corregirVoz,
  esEjercicioLocal,
  esEjercicioTextoGuiado,
  esEjercicioVoz,
} from '@/lib/correctores'
import { permiteOmitidosEnLeccion } from '@/lib/progreso-integridad'
import { construirDetalleErrores } from '@/lib/detalle-errores'
import {
  refutarCorreccion,
  solicitarCorreccion,
  solicitarDiagnostico,
  solicitarExplicacion,
} from '@/lib/ia/cliente'
import type { SolicitudRefutacion } from '@/lib/ia/esquemas'
import { construirSolicitudCorreccion, esEjercicioIa, puedeComprobarIa } from '@/lib/ia/solicitudes'
import type { EjercicioReproducible, LeccionCompleta } from '@/lib/lecciones'
import { esLeccionLlamada } from '@/lib/llamada-leccion'
import {
  guardarProgresoLeccion,
  guardarProgresoRepaso,
  guardarRespuestaRepaso,
} from '@/lib/progreso-cliente'
import type { ResultadoEjercicioProgreso, ResumenProgreso } from '@/lib/progreso-esquemas'
import { pistaDeEjercicio } from '@/lib/pistas'
import { construirSolicitudDiagnostico } from '@/lib/repaso-diagnostico'
import {
  alternarSilencioActivo,
  estaSilencioActivo,
  sonarAcierto,
  sonarCierre,
  sonarError,
} from '@/lib/sonidos-feedback'
import { nombreArchivoRevision } from '@/lib/voz/revision-audio'

import { DetalleErroresLeccion } from './detalle-errores-leccion'
import { EjercicioConversacion } from './ejercicio-conversacion'
import { EjercicioEmparejar } from './ejercicio-emparejar'
import { EjercicioGramatica } from './ejercicio-gramatica'
import { EjercicioHighlighter } from './ejercicio-highlighter'
import { EjercicioLectura } from './ejercicio-lectura'
import { EjercicioLlamada } from './ejercicio-llamada'
import { EjercicioOpcionMultiple } from './ejercicio-opcion-multiple'
import { EjercicioOrdenarPalabras } from './ejercicio-ordenar-palabras'
import { EjercicioTestMixto } from './ejercicio-test-mixto'
import { EjercicioTextoIa } from './ejercicio-texto-ia'
import { EjercicioTrueFalse } from './ejercicio-true-false'
import { EjercicioVoz } from './ejercicio-voz'
import { FasePresentacion } from './fase-presentacion'
import { ModoChat } from './modo-chat'
import { ModoLlamada } from './modo-llamada'
import { TipGramatica } from './tip-gramatica'

type DetalleCorreccion =
  { tipo: 'correccion'; datos: ResultadoCorreccionIa } | { tipo: 'test'; datos: ResultadoTestIa }

const MAX_INTENTOS_REPASO = 3

// La presentación no se evalúa y los ejercicios de voz o conversación pueden
// tener una grabación en curso: en ambos casos el feedback sonoro se omite.
const TIPOS_SIN_SONIDO: ReadonlySet<string> = new Set([
  'presentacion',
  'pronunciar',
  'dictado',
  'conversacion',
  'llamada',
])

const NOMBRES_EJERCICIO_REPASO: Record<string, string> = {
  presentacion: 'una presentación',
  'escuchar-elegir': 'escuchar y elegir',
  'leer-elegir': 'leer y elegir',
  'ordenar-palabras': 'ordenar palabras',
  emparejar: 'emparejar pares',
  'escribir-coreano': 'escribir en coreano',
  'completar-hueco': 'completar el hueco',
  'construir-oracion': 'construir una oración',
  'detectar-error': 'detectar el error',
  pronunciar: 'pronunciar',
  dictado: 'dictado',
  'test-mixto': 'test mixto',
  conversacion: 'conversación',
  llamada: 'una llamada',
  gramatica: 'la gramática',
}

interface PropsReproductorLeccion {
  leccion: LeccionCompleta
  modo?: 'leccion' | 'repaso' | 'revision'
  modoProfundo?: boolean
  repasoIntercalado?: EjercicioReproducible[]
  // Dentro del layout principal el reproductor no debe ocupar la ventana ni
  // fijar su cabecera al borde superior: el encabezado de la app ya es sticky.
  embebido?: boolean
}

export function ReproductorLeccion(props: PropsReproductorLeccion) {
  return (
    <ProveedorSesionAudio>
      <ReproductorLeccionInterno {...props} />
    </ProveedorSesionAudio>
  )
}

function ReproductorLeccionInterno({
  leccion,
  modo = 'leccion',
  modoProfundo = false,
  repasoIntercalado = [],
  embebido = false,
}: PropsReproductorLeccion) {
  const sesionAudio = useSesionAudio()
  // Las tarjetas vencidas se intercalan entre los ejercicios nuevos, nunca en
  // la primera ni en la ultima posicion, para que no rompan el cierre.
  const idsRepaso = useMemo(
    () => new Set(repasoIntercalado.map((ejercicio) => ejercicio.id)),
    [repasoIntercalado],
  )

  const ejercicios = useMemo(() => {
    const base = leccion.ejercicios
    const revisados = repasoIntercalado.slice(0, 2)

    if (revisados.length === 0 || base.length < 4) {
      return base
    }

    const combinados = [...base]
    const posiciones = [
      Math.max(1, Math.floor(base.length / 3)),
      Math.max(2, Math.floor((base.length * 2) / 3)),
    ]

    revisados.forEach((revisado, indiceRevisado) => {
      const posicion = Math.min(
        posiciones[indiceRevisado] ?? combinados.length - 1,
        combinados.length - 1,
      )
      combinados.splice(posicion, 0, revisado)
    })

    return combinados
  }, [leccion.ejercicios, repasoIntercalado])

  const [cola, setCola] = useState<number[]>(() => ejercicios.map((_, posicion) => posicion))
  const [cursor, setCursor] = useState(0)
  const [intentos, setIntentos] = useState<Record<number, number>>({})
  const [diagnostico, setDiagnostico] = useState<ResultadoDiagnosticoIa | null>(null)
  const [cargandoDiagnostico, setCargandoDiagnostico] = useState(false)
  const [valor, setValor] = useState<ValorEjercicio | null>(null)
  const [valores, setValores] = useState<(ValorEjercicio | undefined)[]>([])
  const [omitidos, setOmitidos] = useState<Set<number>>(() => new Set())
  const [resultado, setResultado] = useState<ResultadoEjercicio | null>(null)
  const [resultados, setResultados] = useState<(ResultadoEjercicio | undefined)[]>([])
  const [reinicio, setReinicio] = useState(0)
  const [completado, setCompletado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [detalle, setDetalle] = useState<DetalleCorreccion | null>(null)
  const [metadata, setMetadata] = useState<MetadataProveedorIa | null>(null)
  const [resumen, setResumen] = useState<ResumenProgreso | null>(null)
  const [guardandoProgreso, setGuardandoProgreso] = useState(false)
  const [errorProgreso, setErrorProgreso] = useState(false)
  const [justificacion, setJustificacion] = useState('')
  const [enviandoRefutacion, setEnviandoRefutacion] = useState(false)
  const [refutacionAbierta, setRefutacionAbierta] = useState(false)
  const [pistaVisible, setPistaVisible] = useState(false)
  const [hiloExplicacion, setHiloExplicacion] = useState<{ pregunta: string; respuesta: string }[]>(
    [],
  )
  const [preguntaExplicacion, setPreguntaExplicacion] = useState('')
  const [enviandoExplicacion, setEnviandoExplicacion] = useState(false)
  const [silenciado, setSilenciado] = useState(false)
  const guardadoRef = useRef(false)
  const cierreSonadoRef = useRef(false)

  const diagnosticoPedidoRef = useRef<number | null>(null)

  const indice = cola[cursor] ?? 0
  const total = cola.length
  const ejercicio = ejercicios[indice]
  const pista = ejercicio ? pistaDeEjercicio(ejercicio) : null

  useEffect(() => {
    setPistaVisible(false)
  }, [indice])

  useEffect(() => {
    setSilenciado(estaSilencioActivo())
  }, [])

  useEffect(() => {
    if (!completado || cierreSonadoRef.current) {
      return
    }

    cierreSonadoRef.current = true
    sonarCierre()
  }, [completado])
  // Las lecciones de chat y de llamada se resuelven conversando con la IA
  // y no pasan por el flujo de ejercicios: el reproductor muestra el modo
  // correspondiente directamente.
  const esChat = esLeccionChat(leccion)
  const esLlamada = esLeccionLlamada(leccion)

  // Guarda el valor crudo del ejercicio actual. Los ejercicios locales y los
  // de voz lo envian al servidor para que recalcule el puntaje por su cuenta.
  const registrarValor = useCallback(
    (nuevo: ValorEjercicio) => {
      setValor(nuevo)
      setValores((actual) => {
        const copia = [...actual]
        copia[indice] = nuevo
        return copia
      })
    },
    [indice],
  )

  const guardarProgreso = useCallback(async () => {
    setGuardandoProgreso(true)
    setErrorProgreso(false)

    try {
      const respuestasRepaso = ejercicios.flatMap((item, posicion) => {
        if (!idsRepaso.has(item.id)) {
          return []
        }

        const resultadoItem = resultados[posicion]

        return resultadoItem ? [{ ejercicioId: item.id, puntaje: resultadoItem.puntaje }] : []
      })

      if (respuestasRepaso.length > 0) {
        await Promise.all(
          respuestasRepaso.map((respuesta) =>
            guardarRespuestaRepaso(respuesta.ejercicioId, respuesta.puntaje),
          ),
        )
      }

      const enviados = ejercicios.flatMap((item, posicion): ResultadoEjercicioProgreso[] => {
        if (idsRepaso.has(item.id)) {
          return []
        }

        if (omitidos.has(posicion) && item.tipo === 'pronunciar') {
          return [{ ejercicioId: item.id, omitido: true }]
        }

        const resultadoItem = resultados[posicion]

        if (!resultadoItem) {
          return []
        }

        const valorItem = valores[posicion]

        if ((esEjercicioLocal(item) || esEjercicioVoz(item)) && valorItem) {
          return [{ ejercicioId: item.id, valor: valorItem }]
        }

        return [
          {
            ejercicioId: item.id,
            puntaje: resultadoItem.puntaje,
            correcto: resultadoItem.correcto,
          },
        ]
      })

      if (enviados.length === 0) {
        return
      }

      const guardado =
        modo === 'repaso' || modo === 'revision'
          ? await guardarProgresoRepaso(enviados)
          : await guardarProgresoLeccion(leccion.slug, enviados)

      setResumen(guardado)

      for (const logro of guardado.logros) {
        toast.add({
          title: `Logro desbloqueado: ${logro.nombre}`,
          description: logro.descripcion ?? undefined,
          type: 'success',
        })
      }

      if (guardado.congeladaUsada) {
        toast.add({
          title: 'Usaste una racha congelada',
          description: 'Te saltaste un día, pero tu racha sigue viva.',
          type: 'success',
        })
      }
    } catch (excepcion) {
      setErrorProgreso(true)
      toast.add({
        title: 'No se pudo guardar tu progreso',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setGuardandoProgreso(false)
    }
  }, [ejercicios, idsRepaso, leccion, modo, omitidos, resultados, valores])

  useEffect(() => {
    if (!completado || guardadoRef.current) {
      return
    }

    guardadoRef.current = true
    void guardarProgreso()
  }, [completado, guardarProgreso])

  useEffect(() => {
    if (!ejercicio || !resultado || resultado.correcto || !valor) {
      return
    }

    if (diagnosticoPedidoRef.current === indice) {
      return
    }

    const solicitud = construirSolicitudDiagnostico(ejercicio, valor, leccion.nivelCefr)

    if (!solicitud) {
      return
    }

    diagnosticoPedidoRef.current = indice
    let cancelado = false
    setCargandoDiagnostico(true)

    solicitarDiagnostico(solicitud)
      .then((respuesta) => {
        if (!cancelado) {
          setDiagnostico(respuesta.resultado)
        }
      })
      .catch(() => {
        if (!cancelado) {
          setDiagnostico(null)
        }
      })
      .finally(() => {
        if (!cancelado) {
          setCargandoDiagnostico(false)
        }
      })

    return () => {
      cancelado = true
    }
  }, [ejercicio, resultado, valor, indice, leccion.nivelCefr])

  if (total === 0) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-4 px-6 text-center',
          embebido ? 'py-10' : 'min-h-dvh',
        )}
      >
        <div className="flex w-full max-w-sm animate-entrada flex-col items-center gap-4 rounded-xl border border-border bg-card p-7">
          <span
            className="grid size-14 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground [&_svg]:size-6"
            aria-hidden="true"
          >
            <BookOpenIcon />
          </span>
          <p className="text-sm text-muted-foreground">
            Esta lección todavía no tiene ejercicios disponibles.
          </p>
          <Button
            className="min-h-11 rounded-full px-6"
            nativeButton={false}
            render={<Link href="/panel" />}
          >
            Volver al panel
          </Button>
        </div>
      </div>
    )
  }

  if (completado || !ejercicio) {
    const registrados = resultados.filter(
      (item, posicion): item is ResultadoEjercicio =>
        item !== undefined && !idsRepaso.has(ejercicios[posicion]?.id ?? ''),
    )
    const puntaje = Math.round(
      registrados.reduce((suma, item) => suma + item.puntaje, 0) / Math.max(registrados.length, 1),
    )
    const umbral =
      leccion.tipo === 'prueba-nivel' ? UMBRAL_APROBACION_PRUEBA_NIVEL : UMBRAL_APROBACION_LECCION
    const aprobado = puntaje >= umbral
    const titulosRepasados = Object.keys(intentos)
      .map((clave) => ejercicios[Number(clave)])
      .filter((item): item is EjercicioReproducible => item !== undefined)
      .map((item) => NOMBRES_EJERCICIO_REPASO[item.tipo] ?? item.tipo)
    const erroresLeccion = construirDetalleErrores(ejercicios, resultados, valores).filter(
      (error) => !idsRepaso.has(error.ejercicioId),
    )

    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-5 px-5',
          embebido ? 'py-6' : 'min-h-dvh py-10',
        )}
      >
        <div className="flex w-full max-w-md flex-col items-center gap-5 rounded-xl border border-border bg-card p-7 text-center">
          <AnilloProgreso valor={puntaje} tamano={148} grosor={13}>
            <span className="font-display text-3xl leading-none font-semibold tracking-tight">
              {puntaje}
            </span>
            <span className="text-xs text-muted-foreground">de 100</span>
          </AnilloProgreso>
          <span
            className={cn(
              'grid size-14 shrink-0 place-items-center rounded-xl [&_svg]:size-6',
              aprobado ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
            )}
            aria-hidden="true"
          >
            {aprobado ? <CircleCheckIcon /> : <BookOpenIcon />}
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl leading-tight font-semibold tracking-tight">
              {modo === 'revision'
                ? 'Revisión terminada'
                : aprobado
                  ? '¡Lección completada!'
                  : 'Lección terminada'}
            </h1>
            <p className="text-sm text-balance text-muted-foreground">
              {aprobado
                ? `Superaste la meta de ${umbral} puntos.`
                : `Necesitas ${umbral} para aprobar. Puedes repetirla cuando quieras.`}
            </p>
          </div>
          {resumen ? (
            <div className="flex flex-col items-center gap-2 text-sm">
              <div className="flex flex-wrap items-center justify-center gap-2">
                {modo === 'repaso' || modo === 'revision' ? (
                  <Badge variant="periwinkle">
                    {resumen.tarjetasActualizadas} tarjetas repasadas
                  </Badge>
                ) : (
                  <Badge variant="gold">+{resumen.xpGanado} XP</Badge>
                )}
                <Badge variant="outline">
                  {resumen.racha} {resumen.racha === 1 ? 'día' : 'días'} de racha
                </Badge>
                <Badge variant="outline">Nivel {resumen.nivel}</Badge>
                {resumen.congeladaUsada ? (
                  <Badge variant="success">Racha congelada usada</Badge>
                ) : null}
              </div>
              {modo === 'leccion' ? (
                <span className="text-xs text-muted-foreground">
                  {resumen.tarjetasActualizadas} tarjetas programadas para repaso
                </span>
              ) : null}
              {resumen.logros.length > 0 ? (
                <span className="text-xs text-muted-foreground">
                  Logros: {resumen.logros.map((logro) => logro.nombre).join(', ')}
                </span>
              ) : null}
            </div>
          ) : null}
          {modo === 'leccion' && leccion.siguiente ? (
            <p className="text-sm text-muted-foreground">
              Siguiente: <span className="text-foreground">{leccion.siguiente.titulo}</span>
            </p>
          ) : null}
          {modo === 'repaso' && titulosRepasados.length > 0 ? (
            <div className="flex max-w-md flex-col gap-1 text-center text-sm text-muted-foreground">
              <p className="font-medium text-foreground">
                {titulosRepasados.length === 1
                  ? 'Volviste a practicar hasta dominarlo:'
                  : 'Volviste a practicar hasta dominarlos:'}
              </p>
              <p>{titulosRepasados.join(', ')}</p>
            </div>
          ) : null}
          {(() => {
            const omitidosLeccion = [...omitidos].filter(
              (posicion) => !idsRepaso.has(ejercicios[posicion]?.id ?? ''),
            ).length

            if (omitidosLeccion === 0) {
              return null
            }

            return (
              <p className="max-w-md text-center text-xs text-muted-foreground">
                {omitidosLeccion === 1
                  ? 'Omitiste 1 ejercicio de pronunciación. Puedes practicarlo después en el repaso o en el modo audio.'
                  : `Omitiste ${omitidosLeccion} ejercicios de pronunciación. Puedes practicarlos después en el repaso o en el modo audio.`}
              </p>
            )
          })()}
          <DetalleErroresLeccion errores={erroresLeccion} />
          {modo !== 'repaso' ? (
            <TuAudio nombreArchivo={nombreArchivoRevision(leccion.slug)} className="max-w-none" />
          ) : null}
          <div className="flex flex-wrap justify-center gap-2">
            {modo === 'leccion' && leccion.siguiente ? (
              <Button
                className="min-h-11 rounded-full px-6"
                nativeButton={false}
                render={<Link href={`/lecciones/${leccion.siguiente.slug}`} />}
                onClick={() => sesionAudio?.descartar()}
              >
                Siguiente lección
              </Button>
            ) : null}
            {modo === 'leccion' ? (
              <Button
                variant="outline"
                className="min-h-11 rounded-full"
                onClick={() => {
                  sesionAudio?.descartar()
                  setCola(ejercicios.map((_, posicion) => posicion))
                  setCursor(0)
                  setIntentos({})
                  setDiagnostico(null)
                  setCargandoDiagnostico(false)
                  setValor(null)
                  setValores([])
                  setOmitidos(new Set())
                  setResultado(null)
                  setResultados([])
                  setDetalle(null)
                  setMetadata(null)
                  setResumen(null)
                  setErrorProgreso(false)
                  guardadoRef.current = false
                  cierreSonadoRef.current = false
                  setReinicio((actual) => actual + 1)
                  setCompletado(false)
                }}
              >
                Repetir lección
              </Button>
            ) : null}
            <Button
              variant={modo === 'leccion' && leccion.siguiente ? 'outline' : 'default'}
              className="min-h-11 rounded-full"
              nativeButton={false}
              render={<Link href="/panel" />}
              onClick={() => sesionAudio?.descartar()}
            >
              Volver al panel
            </Button>
          </div>
        </div>
        {guardandoProgreso ? <EstadoCarga titulo="Guardando tu progreso" /> : null}
        {errorProgreso ? (
          <EstadoError
            titulo="No se pudo guardar tu progreso"
            descripcion="Tu puntaje sigue aquí. Reintenta para registrarlo."
            onReintentar={() => void guardarProgreso()}
          />
        ) : null}
      </div>
    )
  }

  const fase = FASE_POR_TIPO[ejercicio.tipo]
  const bloqueado = resultado !== null
  const hayRespuestaPropia = resultados.some(
    (item, posicion) => item !== undefined && !idsRepaso.has(ejercicios[posicion]?.id ?? ''),
  )
  const haySiguienteCalificable = cola.slice(cursor + 1).some((posicion) => {
    const item = ejercicios[posicion]
    return (
      item !== undefined &&
      !idsRepaso.has(item.id) &&
      item.tipo !== 'presentacion' &&
      !omitidos.has(posicion)
    )
  })
  const puedeSaltar =
    modo === 'leccion' &&
    ejercicio.tipo === 'pronunciar' &&
    permiteOmitidosEnLeccion(leccion.tipo) &&
    resultado === null
  const puedeSaltarSinBloquear = hayRespuestaPropia || haySiguienteCalificable
  const puedeRefutar =
    resultado !== null &&
    !resultado.correcto &&
    ((esEjercicioIa(ejercicio) && ejercicio.tipo !== 'test-mixto') || esEjercicioVoz(ejercicio))

  function registrarResultado(nuevoResultado: ResultadoEjercicio) {
    setResultado(nuevoResultado)
    setResultados((actual) => {
      const copia = [...actual]
      copia[indice] = nuevoResultado
      return copia
    })

    if (ejercicio && !TIPOS_SIN_SONIDO.has(ejercicio.tipo)) {
      if (nuevoResultado.correcto) {
        sonarAcierto()
      } else {
        sonarError()
      }
    }
  }

  async function comprobar() {
    if (!ejercicio || !valor || resultado || enviando) {
      return
    }

    if (esEjercicioLocal(ejercicio)) {
      registrarResultado(corregirEjercicio(ejercicio, valor))
      return
    }

    if (esEjercicioVoz(ejercicio)) {
      if (valor.tipo !== 'voz') {
        return
      }

      registrarResultado(corregirVoz(ejercicio, valor))
      return
    }

    if (!esEjercicioIa(ejercicio)) {
      return
    }

    const solicitud = construirSolicitudCorreccion(ejercicio, valor)

    if (!solicitud) {
      return
    }

    setEnviando(true)

    try {
      const respuesta = await solicitarCorreccion(solicitud)
      setMetadata(respuesta.metadata)

      if ('isCorrect' in respuesta.resultado) {
        setDetalle({ tipo: 'correccion', datos: respuesta.resultado })
        registrarResultado({
          correcto: respuesta.resultado.isCorrect,
          puntaje: respuesta.resultado.score,
        })
      } else {
        setDetalle({ tipo: 'test', datos: respuesta.resultado })
        registrarResultado({
          correcto: respuesta.resultado.puntaje >= 80,
          puntaje: respuesta.resultado.puntaje,
          explicacion: respuesta.resultado.resumen,
        })
      }
    } catch (excepcion) {
      if (esEjercicioTextoGuiado(ejercicio)) {
        const respaldo = corregirTextoGuiado(ejercicio, valor)

        registrarResultado(
          respaldo.correcto
            ? {
                ...respaldo,
                explicacion: 'Corrección local: coincide con la respuesta esperada.',
              }
            : respaldo,
        )
        return
      }

      toast.add({
        title: 'No se pudo corregir el ejercicio',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setEnviando(false)
    }
  }

  function limpiarCorreccion() {
    setValor(null)
    setResultado(null)
    setDetalle(null)
    setMetadata(null)
    setDiagnostico(null)
    setCargandoDiagnostico(false)
    setHiloExplicacion([])
    setPreguntaExplicacion('')
    diagnosticoPedidoRef.current = null
  }

  async function preguntarExplicacion() {
    if (!ejercicio || !detalle) {
      return
    }

    const pregunta = preguntaExplicacion.trim()

    if (pregunta.length === 0) {
      return
    }

    const esCorreccion = detalle.tipo === 'correccion'

    setEnviandoExplicacion(true)

    try {
      const { resultado: explicacion } = await solicitarExplicacion({
        tipo: ejercicio.tipo,
        consigna: JSON.stringify(ejercicio.payload).slice(0, 900),
        respuesta: JSON.stringify(valor ?? {}).slice(0, 900),
        correccion: esCorreccion ? detalle.datos.correction : detalle.datos.resumen,
        explicacion: esCorreccion ? detalle.datos.feedback : undefined,
        pregunta,
        nivel: leccion.nivelCefr,
      })

      if (explicacion.respuesta.trim().length > 0) {
        setHiloExplicacion((actual) => [...actual, { pregunta, respuesta: explicacion.respuesta }])
        setPreguntaExplicacion('')
      }
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo abrir la explicación',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    } finally {
      setEnviandoExplicacion(false)
    }
  }

  function comprobacionPermitida(): boolean {
    if (!ejercicio || !valor) {
      return false
    }

    if (
      ejercicio.tipo === 'lectura' ||
      ejercicio.tipo === 'gramatica' ||
      ejercicio.tipo === 'test-mixto'
    ) {
      return (
        valor.tipo === 'test' &&
        valor.respuestas.length === ejercicio.payload.preguntas.length &&
        valor.respuestas.every((respuesta) => respuesta.respuesta.trim().length > 0)
      )
    }

    if (ejercicio.tipo === 'highlighter') {
      return (
        valor.tipo === 'highlighter' &&
        valor.seleccion.length === ejercicio.payload.fragmentos.length
      )
    }

    if (ejercicio.tipo === 'true-false') {
      return (
        valor.tipo === 'verdadero-falso' &&
        valor.respuestas.length === ejercicio.payload.afirmaciones.length
      )
    }

    if (esEjercicioLocal(ejercicio)) {
      return true
    }

    if (esEjercicioVoz(ejercicio)) {
      return valor.tipo === 'voz'
    }

    if (esEjercicioIa(ejercicio)) {
      return puedeComprobarIa(ejercicio, valor)
    }

    return false
  }

  function continuar() {
    const resultadoActual = resultados[indice]
    let longitudCola = cola.length

    if (resultadoActual && !resultadoActual.correcto) {
      const intentosActuales = intentos[indice] ?? 0

      if (intentosActuales < MAX_INTENTOS_REPASO - 1) {
        setCola((actual) => [...actual, indice])
        setIntentos((actual) => ({ ...actual, [indice]: intentosActuales + 1 }))
        longitudCola += 1
      }
    }

    if (cursor + 1 >= longitudCola) {
      setCompletado(true)
      return
    }

    setCursor(cursor + 1)
    limpiarCorreccion()
  }

  function saltarEjercicio() {
    if (!ejercicio || ejercicio.tipo !== 'pronunciar' || resultado) {
      return
    }

    setOmitidos((actual) => new Set(actual).add(indice))
    setResultados((actual) => {
      const copia = [...actual]
      copia[indice] = undefined
      return copia
    })
    setIntentos((actual) => {
      const copia = { ...actual }
      delete copia[indice]
      return copia
    })

    if (cursor + 1 >= cola.length) {
      setCompletado(true)
      return
    }

    setCursor(cursor + 1)
    limpiarCorreccion()
  }

  function reintentar() {
    limpiarCorreccion()
    setReinicio((actual) => actual + 1)
  }

  function construirRefutacion(): SolicitudRefutacion | null {
    if (!ejercicio || !valor || !resultado) {
      return null
    }

    const texto = justificacion.trim()

    if (!texto) {
      return null
    }

    const previo = detalle?.tipo === 'correccion' ? detalle.datos : null
    const resultadoPrevio = {
      isCorrect: resultado.correcto,
      score: resultado.puntaje,
      feedback: previo?.feedback ?? resultado.explicacion ?? '',
      correction: previo?.correction ?? '',
    }

    if (esEjercicioIa(ejercicio) && ejercicio.tipo !== 'test-mixto') {
      const solicitud = construirSolicitudCorreccion(ejercicio, valor)

      if (!solicitud || solicitud.modo !== 'respuesta') {
        return null
      }

      return {
        tipo: solicitud.tipo,
        consigna: solicitud.consigna,
        objetivo: solicitud.objetivo,
        alternativas: solicitud.alternativas,
        regla: solicitud.regla,
        respuesta: solicitud.respuesta,
        justificacion: texto,
        resultadoPrevio,
      }
    }

    if (esEjercicioVoz(ejercicio) && valor.tipo === 'voz') {
      return {
        tipo: ejercicio.tipo,
        consigna: 'Escucha y repite la frase en coreano',
        objetivo: ejercicio.payload.coreano,
        respuesta: valor.transcripcion,
        justificacion: texto,
        resultadoPrevio,
      }
    }

    return null
  }

  async function refutar() {
    const solicitud = construirRefutacion()

    if (!solicitud || enviandoRefutacion) {
      return
    }

    setEnviandoRefutacion(true)

    try {
      const respuesta = await refutarCorreccion(solicitud)
      setDetalle({ tipo: 'correccion', datos: respuesta.resultado })
      setMetadata(respuesta.metadata)
      registrarResultado({
        correcto: respuesta.resultado.isCorrect,
        puntaje: respuesta.resultado.score,
      })
      setRefutacionAbierta(false)
      setJustificacion('')
      toast.add({
        title: respuesta.resultado.isCorrect ? 'Tenías razón' : 'La corrección se mantiene',
        description: respuesta.resultado.feedback,
        type: respuesta.resultado.isCorrect ? 'success' : 'info',
      })
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo revisar tu reclamo',
        description: excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo.',
        type: 'error',
      })
    } finally {
      setEnviandoRefutacion(false)
    }
  }

  function renderizarEjercicio(actual: EjercicioReproducible) {
    switch (actual.tipo) {
      case 'presentacion':
        return <FasePresentacion key={actual.id} payload={actual.payload} />
      case 'escuchar-elegir':
        return (
          <EjercicioOpcionMultiple
            key={actual.id}
            modo="escuchar"
            payload={actual.payload}
            valor={valor?.tipo === 'opcion' ? valor : null}
            bloqueado={bloqueado}
            semilla={actual.id}
            onCambio={registrarValor}
          />
        )
      case 'leer-elegir':
        return (
          <EjercicioOpcionMultiple
            key={actual.id}
            modo="leer"
            payload={actual.payload}
            valor={valor?.tipo === 'opcion' ? valor : null}
            bloqueado={bloqueado}
            semilla={actual.id}
            onCambio={registrarValor}
          />
        )
      case 'ordenar-palabras':
        return (
          <EjercicioOrdenarPalabras
            key={actual.id}
            payload={actual.payload}
            bloqueado={bloqueado}
            reinicio={reinicio}
            onCambio={registrarValor}
          />
        )
      case 'emparejar':
        return (
          <EjercicioEmparejar
            key={actual.id}
            payload={actual.payload}
            bloqueado={bloqueado}
            reinicio={reinicio}
            semilla={actual.id}
            onCambio={registrarValor}
          />
        )
      case 'escribir-coreano':
        return (
          <EjercicioTextoIa
            key={actual.id}
            tipo="escribir-coreano"
            payload={actual.payload}
            valor={valor?.tipo === 'texto' ? valor : null}
            bloqueado={bloqueado}
            onCambio={registrarValor}
          />
        )
      case 'completar-hueco':
        return (
          <EjercicioTextoIa
            key={actual.id}
            tipo="completar-hueco"
            payload={actual.payload}
            valor={valor?.tipo === 'texto' ? valor : null}
            bloqueado={bloqueado}
            onCambio={registrarValor}
          />
        )
      case 'construir-oracion':
        return (
          <EjercicioTextoIa
            key={actual.id}
            tipo="construir-oracion"
            payload={actual.payload}
            valor={valor?.tipo === 'texto' ? valor : null}
            bloqueado={bloqueado}
            onCambio={registrarValor}
          />
        )
      case 'detectar-error':
        return (
          <EjercicioTextoIa
            key={actual.id}
            tipo="detectar-error"
            payload={actual.payload}
            valor={valor?.tipo === 'texto' ? valor : null}
            bloqueado={bloqueado}
            onCambio={registrarValor}
          />
        )
      case 'pronunciar':
        return (
          <EjercicioVoz
            key={actual.id}
            modo="pronunciar"
            payload={actual.payload}
            valor={valor?.tipo === 'voz' ? valor : null}
            bloqueado={bloqueado}
            onCambio={registrarValor}
          />
        )
      case 'dictado':
        return (
          <EjercicioVoz
            key={actual.id}
            modo="dictado"
            payload={actual.payload}
            valor={valor?.tipo === 'voz' ? valor : null}
            bloqueado={bloqueado}
            onCambio={registrarValor}
          />
        )
      case 'conversacion':
        return (
          <EjercicioConversacion
            key={actual.id}
            payload={actual.payload}
            nivel={leccion.nivelCefr}
            tituloLeccion={leccion.titulo}
            unidadTitulo={leccion.unidadTitulo}
            bloqueado={bloqueado}
            onResultado={registrarResultado}
          />
        )
      case 'llamada':
        return (
          <EjercicioLlamada
            key={actual.id}
            payload={actual.payload}
            nivel={leccion.nivelCefr}
            contexto={{
              cursoTitulo: leccion.cursoTitulo,
              nivelCefr: leccion.nivelCefr,
              unidadTitulo: leccion.unidadTitulo,
              leccionTitulo: leccion.titulo,
              temas: [leccion.titulo],
            }}
            bloqueado={bloqueado}
            onResultado={registrarResultado}
          />
        )
      case 'test-mixto':
        return (
          <EjercicioTestMixto
            key={actual.id}
            payload={actual.payload}
            valor={valor?.tipo === 'test' ? valor : null}
            bloqueado={bloqueado}
            semilla={actual.id}
            onCambio={registrarValor}
          />
        )
      case 'lectura':
        return (
          <EjercicioLectura
            key={actual.id}
            payload={actual.payload}
            valor={valor?.tipo === 'test' ? valor : null}
            bloqueado={bloqueado}
            semilla={actual.id}
            onCambio={registrarValor}
          />
        )
      case 'gramatica':
        return (
          <EjercicioGramatica
            key={actual.id}
            payload={actual.payload}
            valor={valor?.tipo === 'test' ? valor : null}
            bloqueado={bloqueado}
            semilla={actual.id}
            onCambio={registrarValor}
          />
        )
      case 'highlighter':
        return (
          <EjercicioHighlighter
            key={actual.id}
            payload={actual.payload}
            valor={valor?.tipo === 'highlighter' ? valor : null}
            bloqueado={bloqueado}
            onCambio={registrarValor}
          />
        )
      case 'true-false':
        return (
          <EjercicioTrueFalse
            key={actual.id}
            payload={actual.payload}
            valor={valor?.tipo === 'verdadero-falso' ? valor : null}
            bloqueado={bloqueado}
            onCambio={registrarValor}
          />
        )
    }
  }

  return (
    <div className={cn('flex flex-col', !embebido && 'min-h-dvh')}>
      <header
        className={cn(
          'border-b border-border/40 bg-background transition-all duration-300',
          embebido ? 'relative' : 'sticky top-0 z-40',
        )}
      >
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3 sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="min-h-11 min-w-11 rounded-full"
            nativeButton={false}
            render={<Link href="/panel" aria-label="Salir de la lección" />}
          >
            <XIcon />
          </Button>
          <AnilloProgreso
            valor={((cursor + (resultado ? 1 : 0)) / total) * 100}
            tamano={44}
            grosor={5}
          >
            <span className="text-[0.7rem] font-semibold tabular-nums">{cursor + 1}</span>
          </AnilloProgreso>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate font-display text-sm font-semibold tracking-tight">
              {leccion.titulo}
            </span>
            <span className="text-xs text-muted-foreground">
              {esChat
                ? 'Chat'
                : esLlamada
                  ? 'Llamada'
                  : `${NOMBRES_FASE[fase]} · ${ETIQUETAS_INTENCION[leccion.intencion as IntencionLeccion] ?? leccion.intencion}`}
            </span>
          </div>
          {!esChat && !esLlamada ? (
            <Badge variant="periwinkle" className="hidden sm:inline-flex">
              {cursor + 1} de {total}
            </Badge>
          ) : null}
          <Button
            variant="ghost"
            size="icon"
            className="min-h-11 min-w-11 rounded-full"
            onClick={() => setSilenciado(alternarSilencioActivo())}
            aria-label={silenciado ? 'Activar los sonidos' : 'Silenciar los sonidos'}
            aria-pressed={silenciado}
            title={silenciado ? 'Activar los sonidos' : 'Silenciar los sonidos'}
          >
            {silenciado ? <VolumeXIcon /> : <Volume2Icon />}
          </Button>
          {leccion.regla ? (
            <TipGramatica
              regla={leccion.regla}
              profundo={modoProfundo}
              notaError={
                detalle?.tipo === 'correccion' ? detalle.datos.grammarRuleApplied : undefined
              }
            />
          ) : null}
        </div>
      </header>
      <main className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col gap-7 px-4 py-8 sm:px-6">
        {esChat ? (
          <ModoChat leccion={leccion} />
        ) : esLlamada ? (
          <ModoLlamada leccion={leccion} />
        ) : (
          <>
            {pista && !resultado ? (
              <div className="flex flex-col gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 self-start rounded-full"
                  onClick={() => setPistaVisible((visible) => !visible)}
                >
                  <LightbulbIcon />
                  {pistaVisible ? 'Ocultar pista' : 'Ver pista'}
                </Button>
                {pistaVisible ? <HintEjercicio hint={pista} /> : null}
              </div>
            ) : null}
            {renderizarEjercicio(ejercicio)}
          </>
        )}
        {resultado ? (
          <div
            role="status"
            className={cn(
              'animate-entrada rounded-xl border p-4 sm:p-5',
              resultado.correcto
                ? 'border-success/40 bg-success/10'
                : 'border-destructive/40 bg-destructive/10',
            )}
          >
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  'grid size-11 shrink-0 place-items-center rounded-2xl [&_svg]:size-6',
                  resultado.correcto
                    ? 'bg-success/15 text-success'
                    : 'bg-destructive/15 text-destructive',
                )}
                aria-hidden="true"
              >
                {resultado.correcto ? <CircleCheckIcon /> : <CircleXIcon />}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className={cn(
                      'font-display text-lg leading-tight font-semibold tracking-tight',
                      resultado.correcto ? 'text-success' : 'text-destructive',
                    )}
                  >
                    {resultado.correcto ? '¡Correcto!' : 'No es correcto todavía'}
                  </p>
                  <Badge variant={resultado.correcto ? 'success' : 'outline'}>
                    Puntaje {resultado.puntaje}
                  </Badge>
                </div>
                {detalle?.tipo === 'correccion' ? (
                  <div className="flex flex-col gap-2 rounded-2xl bg-background/50 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium">{detalle.datos.correction}</p>
                      {detalle.datos.correction ? (
                        <BotonAudio
                          texto={detalle.datos.correction}
                          etiqueta="Reproducir la corrección"
                        />
                      ) : null}
                    </div>
                    <p className="text-muted-foreground">{detalle.datos.feedback}</p>
                    {detalle.datos.explanation ? (
                      <p className="text-xs text-muted-foreground">{detalle.datos.explanation}</p>
                    ) : null}
                    {detalle.datos.grammarRuleApplied ? (
                      <HintEjercicio
                        hint={{ tipo: 'regla', texto: detalle.datos.grammarRuleApplied }}
                        className="text-xs"
                      />
                    ) : null}
                    {detalle.datos.nextHint ? (
                      <HintEjercicio
                        hint={{ tipo: 'pista', texto: detalle.datos.nextHint }}
                        className="text-xs"
                      />
                    ) : null}
                    {metadata ? (
                      <EtiquetaProveedorIa metadata={metadata} className="self-start" />
                    ) : null}
                  </div>
                ) : null}
                {detalle?.tipo === 'test' ? (
                  <div className="flex flex-col gap-2 rounded-2xl bg-background/50 p-3">
                    <p className="text-muted-foreground">{detalle.datos.resumen}</p>
                    <ul className="flex flex-col gap-1 text-xs">
                      {detalle.datos.preguntas.map((pregunta, posicion) => (
                        <li key={pregunta.id} className="flex gap-2">
                          <span
                            className={cn(
                              'shrink-0 font-medium',
                              pregunta.correcto ? 'text-success' : 'text-destructive',
                            )}
                          >
                            {pregunta.correcto ? 'Correcta' : 'Revisar'}
                          </span>
                          <span className="text-muted-foreground">
                            {posicion + 1}. {pregunta.feedback}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {metadata ? (
                      <EtiquetaProveedorIa metadata={metadata} className="self-start" />
                    ) : null}
                  </div>
                ) : null}
                {!detalle && resultado.explicacion ? (
                  <p className="text-muted-foreground">{resultado.explicacion}</p>
                ) : null}
                {detalle ? (
                  <div className="flex flex-col gap-2 rounded-2xl border border-border bg-background/50 p-3">
                    <p className="text-xs font-medium text-muted-foreground">
                      ¿Quieres entender mejor esta respuesta? Pregunta por qué.
                    </p>
                    {hiloExplicacion.length > 0 ? (
                      <ul className="flex flex-col gap-2 text-xs">
                        {hiloExplicacion.map((intercambio, posicion) => (
                          <li key={posicion} className="flex flex-col gap-1">
                            <p className="font-medium">{intercambio.pregunta}</p>
                            <p className="text-muted-foreground">{intercambio.respuesta}</p>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <textarea
                      value={preguntaExplicacion}
                      onChange={(evento) => setPreguntaExplicacion(evento.target.value)}
                      maxLength={300}
                      rows={2}
                      placeholder="Por ejemplo: ¿por qué se usa esta partícula?"
                      className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={enviandoExplicacion}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-11 self-start rounded-full"
                      onClick={() => void preguntarExplicacion()}
                      disabled={enviandoExplicacion || preguntaExplicacion.trim().length === 0}
                    >
                      {enviandoExplicacion ? 'Pensando...' : 'Preguntar'}
                    </Button>
                  </div>
                ) : null}
                {!resultado.correcto ? (
                  <div className="rounded-2xl border border-warning/40 bg-warning/10 p-3 text-xs">
                    {cargandoDiagnostico ? (
                      <p className="text-muted-foreground">Analizando tu error...</p>
                    ) : diagnostico ? (
                      <div className="flex flex-col gap-2">
                        <p className="text-sm font-medium text-foreground">
                          {diagnostico.diagnostico}
                        </p>
                        <HintEjercicio hint={{ tipo: 'pista', texto: diagnostico.pista }} />
                      </div>
                    ) : null}
                  </div>
                ) : null}
                {puedeRefutar ? (
                  <div>
                    {refutacionAbierta ? (
                      <div className="flex flex-col gap-2">
                        <textarea
                          value={justificacion}
                          onChange={(evento) => setJustificacion(evento.target.value)}
                          maxLength={500}
                          rows={3}
                          placeholder="Explica por qué crees que tu respuesta es correcta..."
                          className="w-full resize-none rounded-2xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={enviandoRefutacion}
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            className="min-h-11 rounded-full"
                            onClick={() => void refutar()}
                            disabled={enviandoRefutacion || justificacion.trim().length === 0}
                          >
                            {enviandoRefutacion ? 'Revisando...' : 'Enviar reclamo'}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="min-h-11 rounded-full"
                            onClick={() => setRefutacionAbierta(false)}
                            disabled={enviandoRefutacion}
                          >
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="min-h-11 rounded-full"
                        onClick={() => setRefutacionAbierta(true)}
                      >
                        <MessageSquareWarningIcon />
                        No estoy de acuerdo
                      </Button>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </main>
      {!esChat && !esLlamada ? (
        <footer
          className={cn(
            'border-t border-border/40 bg-background px-4 py-4 transition-all duration-300 sm:px-6',
            embebido ? 'relative' : 'sticky bottom-0',
          )}
        >
          <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">
              Ejercicio {cursor + 1} de {total}
            </span>
            <div className="flex flex-wrap justify-end gap-2">
              {puedeSaltar ? (
                <DialogoConfirmacion
                  disparador={
                    <Button
                      variant="outline"
                      className="min-h-11 rounded-full"
                      disabled={!puedeSaltarSinBloquear}
                    >
                      <SkipForwardIcon className="size-4" aria-hidden="true" />
                      Saltar
                    </Button>
                  }
                  titulo="¿Saltar este ejercicio de pronunciación?"
                  descripcion="No contará como error ni acierto. Podrás practicarlo después en el repaso o en el modo audio."
                  textoConfirmar="Saltar ejercicio"
                  onConfirmar={saltarEjercicio}
                />
              ) : null}
              {ejercicio.tipo === 'presentacion' ? (
                <Button className="min-h-11 rounded-full px-6" onClick={continuar}>
                  Continuar
                </Button>
              ) : resultado ? (
                <>
                  {!resultado.correcto && modo === 'leccion' ? (
                    <Button
                      variant="outline"
                      className="min-h-11 rounded-full"
                      onClick={reintentar}
                    >
                      Reintentar
                    </Button>
                  ) : null}
                  <Button className="min-h-11 rounded-full px-6" onClick={continuar}>
                    {!resultado.correcto && (intentos[indice] ?? 0) < MAX_INTENTOS_REPASO - 1
                      ? 'Volver a practicar'
                      : 'Continuar'}
                  </Button>
                </>
              ) : ejercicio.tipo === 'conversacion' || ejercicio.tipo === 'llamada' ? null : (
                <Button
                  className="min-h-11 rounded-full px-6"
                  onClick={() => void comprobar()}
                  disabled={!comprobacionPermitida() || enviando}
                >
                  {enviando ? 'Comprobando...' : 'Comprobar'}
                </Button>
              )}
            </div>
          </div>
        </footer>
      ) : null}
    </div>
  )
}
