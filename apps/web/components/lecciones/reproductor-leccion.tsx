'use client'

import { FASE_POR_TIPO, NOMBRES_FASE } from '@lingua/config'
import type {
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@lingua/ui/components/dialog'
import { EstadoCarga } from '@lingua/ui/components/estado-carga'
import { EstadoError } from '@lingua/ui/components/estado-error'
import { EstadoExito } from '@lingua/ui/components/estado-exito'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import { BookOpenIcon, MessageSquareWarningIcon, XIcon } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import { BarraProgreso } from '@/components/panel/barra-progreso'
import { corregirEjercicio, corregirVoz, esEjercicioLocal, esEjercicioVoz } from '@/lib/correctores'
import { refutarCorreccion, solicitarCorreccion, solicitarDiagnostico } from '@/lib/ia/cliente'
import type { SolicitudRefutacion } from '@/lib/ia/esquemas'
import { construirSolicitudCorreccion, esEjercicioIa, puedeComprobarIa } from '@/lib/ia/solicitudes'
import type { EjercicioReproducible, LeccionCompleta } from '@/lib/lecciones'
import { guardarProgresoLeccion, guardarProgresoRepaso } from '@/lib/progreso-cliente'
import type { ResultadoEjercicioProgreso, ResumenProgreso } from '@/lib/progreso-esquemas'
import { construirSolicitudDiagnostico } from '@/lib/repaso-diagnostico'

import { EjercicioConversacion } from './ejercicio-conversacion'
import { EjercicioEmparejar } from './ejercicio-emparejar'
import { EjercicioGramatica } from './ejercicio-gramatica'
import { EjercicioLectura } from './ejercicio-lectura'
import { EjercicioOpcionMultiple } from './ejercicio-opcion-multiple'
import { EjercicioOrdenarPalabras } from './ejercicio-ordenar-palabras'
import { EjercicioTestMixto } from './ejercicio-test-mixto'
import { EjercicioTextoIa } from './ejercicio-texto-ia'
import { EjercicioVoz } from './ejercicio-voz'
import { FasePresentacion } from './fase-presentacion'
import { PanelGramatica } from './panel-gramatica'

type DetalleCorreccion =
  { tipo: 'correccion'; datos: ResultadoCorreccionIa } | { tipo: 'test'; datos: ResultadoTestIa }

const MAX_INTENTOS_REPASO = 3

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
  gramatica: 'la gramática',
}

interface PropsReproductorLeccion {
  leccion: LeccionCompleta
  modo?: 'leccion' | 'repaso'
  modoProfundo?: boolean
}

export function ReproductorLeccion({
  leccion,
  modo = 'leccion',
  modoProfundo = false,
}: PropsReproductorLeccion) {
  const [cola, setCola] = useState<number[]>(() =>
    leccion.ejercicios.map((_, posicion) => posicion),
  )
  const [cursor, setCursor] = useState(0)
  const [intentos, setIntentos] = useState<Record<number, number>>({})
  const [diagnostico, setDiagnostico] = useState<ResultadoDiagnosticoIa | null>(null)
  const [cargandoDiagnostico, setCargandoDiagnostico] = useState(false)
  const [valor, setValor] = useState<ValorEjercicio | null>(null)
  const [valores, setValores] = useState<(ValorEjercicio | undefined)[]>([])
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
  const guardadoRef = useRef(false)
  const diagnosticoPedidoRef = useRef<number | null>(null)

  const indice = cola[cursor] ?? 0
  const total = cola.length
  const ejercicio = leccion.ejercicios[indice]

  // Guarda el valor crudo del ejercicio actual. Los ejercicios locales lo
  // envian al servidor para que recalcule el puntaje por su cuenta.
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
      const enviados = leccion.ejercicios.flatMap(
        (item, posicion): ResultadoEjercicioProgreso[] => {
          const resultadoItem = resultados[posicion]

          if (!resultadoItem) {
            return []
          }

          const valorItem = valores[posicion]

          if (esEjercicioLocal(item) && valorItem) {
            return [{ ejercicioId: item.id, valor: valorItem }]
          }

          return [
            {
              ejercicioId: item.id,
              puntaje: resultadoItem.puntaje,
              correcto: resultadoItem.correcto,
            },
          ]
        },
      )

      if (enviados.length === 0) {
        return
      }

      const guardado =
        modo === 'repaso'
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
  }, [leccion, modo, resultados, valores])

  useEffect(() => {
    if (!completado || guardadoRef.current) {
      return
    }

    guardadoRef.current = true
    void guardarProgreso()
  }, [completado, guardarProgreso])

  useEffect(() => {
    if (modo !== 'repaso' || !ejercicio || !resultado || resultado.correcto || !valor) {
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
  }, [modo, ejercicio, resultado, valor, indice, leccion.nivelCefr])

  if (total === 0) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm text-muted-foreground">
          Esta lección todavía no tiene ejercicios disponibles.
        </p>
        <Button nativeButton={false} render={<Link href="/panel" />}>
          Volver al panel
        </Button>
      </div>
    )
  }

  if (completado || !ejercicio) {
    const registrados = resultados.filter((item): item is ResultadoEjercicio => item !== undefined)
    const puntaje = Math.round(
      registrados.reduce((suma, item) => suma + item.puntaje, 0) / Math.max(registrados.length, 1),
    )
    const aprobado = puntaje >= 80
    const titulosRepasados = Object.keys(intentos)
      .map((clave) => leccion.ejercicios[Number(clave)])
      .filter((item): item is EjercicioReproducible => item !== undefined)
      .map((item) => NOMBRES_EJERCICIO_REPASO[item.tipo] ?? item.tipo)

    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6">
        <EstadoExito
          titulo={aprobado ? '¡Lección completada!' : 'Lección terminada'}
          descripcion={`Puntaje: ${puntaje} de 100`}
        />
        {!aprobado ? (
          <p className="max-w-sm text-center text-sm text-muted-foreground">
            Necesitas 80 para aprobar. Puedes repetirla cuando quieras.
          </p>
        ) : null}
        {guardandoProgreso ? <EstadoCarga titulo="Guardando tu progreso" /> : null}
        {errorProgreso ? (
          <EstadoError
            titulo="No se pudo guardar tu progreso"
            descripcion="Tu puntaje sigue aquí. Reintenta para registrarlo."
            onReintentar={() => void guardarProgreso()}
          />
        ) : null}
        {resumen ? (
          <div className="flex max-w-md flex-wrap items-center justify-center gap-2 text-sm">
            {modo === 'repaso' ? (
              <Badge variant="secondary">{resumen.tarjetasActualizadas} tarjetas repasadas</Badge>
            ) : (
              <Badge variant="secondary">+{resumen.xpGanado} XP</Badge>
            )}
            <Badge variant="outline">
              {resumen.racha} {resumen.racha === 1 ? 'día' : 'días'} de racha
            </Badge>
            <Badge variant="outline">Nivel {resumen.nivel}</Badge>
            {resumen.congeladaUsada ? <Badge variant="outline">Racha congelada usada</Badge> : null}
            {modo === 'leccion' ? (
              <span className="text-muted-foreground">
                {resumen.tarjetasActualizadas} tarjetas programadas para repaso
              </span>
            ) : null}
            {resumen.logros.length > 0 ? (
              <span className="text-muted-foreground">
                Logros: {resumen.logros.map((logro) => logro.nombre).join(', ')}
              </span>
            ) : null}
          </div>
        ) : null}
        {modo === 'leccion' && leccion.siguiente ? (
          <p className="text-sm text-muted-foreground">Siguiente: {leccion.siguiente.titulo}</p>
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
        <div className="flex flex-wrap justify-center gap-2">
          {modo === 'leccion' && leccion.siguiente ? (
            <Button
              nativeButton={false}
              render={<Link href={`/lecciones/${leccion.siguiente.slug}`} />}
            >
              Siguiente lección
            </Button>
          ) : null}
          {modo === 'leccion' ? (
            <Button
              variant="outline"
              onClick={() => {
                setCola(leccion.ejercicios.map((_, posicion) => posicion))
                setCursor(0)
                setIntentos({})
                setDiagnostico(null)
                setCargandoDiagnostico(false)
                setValor(null)
                setValores([])
                setResultado(null)
                setResultados([])
                setDetalle(null)
                setMetadata(null)
                setResumen(null)
                setErrorProgreso(false)
                guardadoRef.current = false
                setReinicio((actual) => actual + 1)
                setCompletado(false)
              }}
            >
              Repetir lección
            </Button>
          ) : null}
          <Button
            variant={modo === 'leccion' && leccion.siguiente ? 'outline' : 'default'}
            nativeButton={false}
            render={<Link href="/panel" />}
          >
            Volver al panel
          </Button>
        </div>
      </div>
    )
  }

  const fase = FASE_POR_TIPO[ejercicio.tipo]
  const bloqueado = resultado !== null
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
    diagnosticoPedidoRef.current = null
  }

  function comprobacionPermitida(): boolean {
    if (!ejercicio || !valor) {
      return false
    }

    if (ejercicio.tipo === 'lectura' || ejercicio.tipo === 'gramatica') {
      return (
        valor.tipo === 'test' &&
        valor.respuestas.length === ejercicio.payload.preguntas.length &&
        valor.respuestas.every((respuesta) => respuesta.respuesta.trim().length > 0)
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
    const esRepaso = modo === 'repaso'
    let longitudCola = cola.length

    if (esRepaso && resultadoActual && !resultadoActual.correcto) {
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
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/95 px-4 py-3 backdrop-blur transition-all duration-300 sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            nativeButton={false}
            render={<Link href="/panel" aria-label="Salir de la lección" />}
          >
            <XIcon />
          </Button>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-medium">{leccion.titulo}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{NOMBRES_FASE[fase]}</span>
            </div>
            <BarraProgreso progreso={(cursor + (resultado ? 1 : 0)) / total} className="h-1.5" />
          </div>
          {leccion.regla ? (
            <Dialog>
              <DialogTrigger render={<Button variant="outline" size="sm" />}>
                <BookOpenIcon />
                <span className="hidden sm:inline">Ver gramática</span>
              </DialogTrigger>
              <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Gramática de la lección</DialogTitle>
                  <DialogDescription>{leccion.regla.nombre}</DialogDescription>
                </DialogHeader>
                <PanelGramatica regla={leccion.regla} profundo={modoProfundo} />
              </DialogContent>
            </Dialog>
          ) : null}
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        {renderizarEjercicio(ejercicio)}
        {resultado ? (
          <div
            role="status"
            className={cn(
              'rounded-2xl border p-3 text-sm transition-colors duration-200',
              resultado.correcto
                ? 'border-success/40 bg-success/10'
                : 'border-destructive/40 bg-destructive/10',
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p
                className={cn(
                  'font-medium',
                  resultado.correcto ? 'text-success' : 'text-destructive',
                )}
              >
                {resultado.correcto ? '¡Correcto!' : 'No es correcto todavía'}
              </p>
              <span className="text-xs text-muted-foreground">Puntaje: {resultado.puntaje}</span>
            </div>
            {detalle?.tipo === 'correccion' ? (
              <div className="mt-2 flex flex-col gap-2">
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
                  <p className="text-xs">Regla aplicada: {detalle.datos.grammarRuleApplied}</p>
                ) : null}
                {detalle.datos.nextHint ? (
                  <p className="text-xs text-muted-foreground">Pista: {detalle.datos.nextHint}</p>
                ) : null}
                {metadata ? (
                  <EtiquetaProveedorIa metadata={metadata} className="self-start" />
                ) : null}
              </div>
            ) : null}
            {detalle?.tipo === 'test' ? (
              <div className="mt-2 flex flex-col gap-2">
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
              <p className="mt-1 text-muted-foreground">{resultado.explicacion}</p>
            ) : null}
            {modo === 'repaso' && !resultado.correcto ? (
              <div className="mt-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs">
                {cargandoDiagnostico ? (
                  <p className="text-muted-foreground">Analizando tu error...</p>
                ) : diagnostico ? (
                  <div className="flex flex-col gap-1">
                    <p className="font-medium text-foreground">{diagnostico.diagnostico}</p>
                    <p className="text-muted-foreground">{diagnostico.pista}</p>
                  </div>
                ) : null}
              </div>
            ) : null}
            {puedeRefutar ? (
              <div className="mt-2">
                {refutacionAbierta ? (
                  <div className="flex flex-col gap-2">
                    <textarea
                      value={justificacion}
                      onChange={(evento) => setJustificacion(evento.target.value)}
                      maxLength={500}
                      rows={3}
                      placeholder="Explica por qué crees que tu respuesta es correcta..."
                      className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={enviandoRefutacion}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        onClick={() => void refutar()}
                        disabled={enviandoRefutacion || justificacion.trim().length === 0}
                      >
                        {enviandoRefutacion ? 'Revisando...' : 'Enviar reclamo'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setRefutacionAbierta(false)}
                        disabled={enviandoRefutacion}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => setRefutacionAbierta(true)}>
                    <MessageSquareWarningIcon />
                    No estoy de acuerdo
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        ) : null}
      </main>
      <footer className="sticky bottom-0 border-t bg-background/95 px-4 py-4 backdrop-blur transition-all duration-300 sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            Ejercicio {cursor + 1} de {total}
          </span>
          <div className="flex gap-2">
            {ejercicio.tipo === 'presentacion' ? (
              <Button onClick={continuar}>Continuar</Button>
            ) : resultado ? (
              <>
                {!resultado.correcto && modo === 'leccion' ? (
                  <Button variant="outline" onClick={reintentar}>
                    Reintentar
                  </Button>
                ) : null}
                <Button onClick={continuar}>
                  {!resultado.correcto &&
                  modo === 'repaso' &&
                  (intentos[indice] ?? 0) < MAX_INTENTOS_REPASO - 1
                    ? 'Volver a practicar'
                    : 'Continuar'}
                </Button>
              </>
            ) : ejercicio.tipo === 'conversacion' ? null : (
              <Button
                onClick={() => void comprobar()}
                disabled={!comprobacionPermitida() || enviando}
              >
                {enviando ? 'Comprobando...' : 'Comprobar'}
              </Button>
            )}
          </div>
        </div>
      </footer>
    </div>
  )
}
