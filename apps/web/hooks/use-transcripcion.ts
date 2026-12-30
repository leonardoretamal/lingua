'use client'

import { toast } from '@lingua/ui/components/toast'
import { useCallback, useEffect, useRef, useState } from 'react'

import { useSesionAudio } from '@/components/audio/sesion-audio'
import {
  convertirAWav,
  iniciarGrabacion,
  iniciarReconocimientoNavegador,
  normalizarTranscripcion,
  type GrabacionEnCurso,
  type OpcionesGrabacion,
  type ReconocimientoEnCurso,
} from '@/lib/ia/audio'
import { transcribirAudio } from '@/lib/ia/cliente'
import {
  crearDetectorSilencio,
  type DetectorSilencio,
  type LecturaDetector,
} from '@/lib/voz/deteccion-silencio'
import {
  MOTOR_TINYASR,
  esMotorTranscripcion,
  motorInicial,
  motorTrasRespaldo,
  type MotorTranscripcion,
} from '@/lib/voz/motor-transcripcion'
import { leerMuestrasWav } from '@/lib/voz/revision-audio'
import { iniciarCapturaMicrofono, type CapturaMicrofono } from '@/lib/voz/tinyasr/captura'
import { cargarMotorTinyAsr, esTinyAsrSoportado, type MotorTinyAsr } from '@/lib/voz/tinyasr/motor'
import {
  aplicarEventos,
  crearEstadoReconocimiento,
  leerTextoReconocimiento,
  type EstadoReconocimiento,
  type EventoReconocimiento,
} from '@/lib/voz/tinyasr/protocolo'

export type EstadoTranscripcion = 'inactivo' | 'cargando' | 'grabando' | 'transcribiendo'

export interface OpcionesTranscripcion {
  onAutoDetener?: (texto: string | null) => void
  onSinHabla?: () => void
  silencioMs?: number
}

interface ConfiguracionPruebaVoz {
  texto: string
  pasoMs?: number
  inicioMs?: number
  audioMs?: number
  autoDetenerMs?: number
  motor?: MotorTranscripcion
}

declare global {
  interface Window {
    __LINGUA_VOZ_PRUEBA__?: ConfiguracionPruebaVoz
  }
}

interface PruebaActiva {
  texto: string
  palabras: string[]
  indice: number
  temporizador: number | null
  configuracion: ConfiguracionPruebaVoz
}

function tonoDePrueba(duracionMs: number): Float32Array {
  const total = Math.max(0, Math.round((duracionMs / 1000) * 16000))
  const muestras = new Float32Array(total)

  for (let posicion = 0; posicion < total; posicion += 1) {
    muestras[posicion] = Math.sin((2 * Math.PI * 440 * posicion) / 16000) * 0.2
  }

  return muestras
}

function erroresDePermiso(excepcion: unknown): boolean {
  if (!(excepcion instanceof Error)) {
    return false
  }

  return ['NotAllowedError', 'NotFoundError', 'NotReadableError', 'SecurityError'].includes(
    excepcion.name,
  )
}

function unirPiezas(piezas: Float32Array[]): Float32Array {
  const total = piezas.reduce((suma, pieza) => suma + pieza.length, 0)
  const resultado = new Float32Array(total)
  let desplazamiento = 0

  for (const pieza of piezas) {
    resultado.set(pieza, desplazamiento)
    desplazamiento += pieza.length
  }

  return resultado
}

export function useTranscripcion(opciones: OpcionesTranscripcion = {}) {
  const [estado, setEstado] = useState<EstadoTranscripcion>('inactivo')
  const [progreso, setProgreso] = useState<number | null>(null)
  const [enVivo, setEnVivo] = useState('')
  const [motor, setMotor] = useState<MotorTranscripcion | null>(null)
  const agregarClip = useSesionAudio()?.agregarClip
  const agregarClipRef = useRef(agregarClip)
  agregarClipRef.current = agregarClip

  const grabacionRef = useRef<GrabacionEnCurso | null>(null)
  const reconocimientoRef = useRef<ReconocimientoEnCurso | null>(null)
  const iniciandoRef = useRef(false)
  const montadoRef = useRef(true)
  const modoRef = useRef<'tinyasr' | 'respaldo' | 'prueba' | null>(null)
  const motorRef = useRef<MotorTinyAsr | null>(null)
  const capturaRef = useRef<CapturaMicrofono | null>(null)
  const detectorRef = useRef<DetectorSilencio | null>(null)
  const estadoRecRef = useRef<EstadoReconocimiento | null>(null)
  const muestrasClipRef = useRef<Float32Array[]>([])
  const promesaFinalRef = useRef<Promise<{ texto: string | null }> | null>(null)
  const resultadoPendienteRef = useRef<{ texto: string | null } | null>(null)
  const autoDisparadoRef = useRef(false)
  const maxDisparadoRef = useRef(false)
  const enVivoRef = useRef('')
  const pruebaRef = useRef<PruebaActiva | null>(null)
  const turnoRef = useRef(0)

  const autoDetenerRef = useRef(opciones.onAutoDetener)
  autoDetenerRef.current = opciones.onAutoDetener
  const sinHablaRef = useRef(opciones.onSinHabla)
  sinHablaRef.current = opciones.onSinHabla
  const silencioRef = useRef(opciones.silencioMs)
  silencioRef.current = opciones.silencioMs
  const detenerRef = useRef<() => Promise<string | null>>(async () => null)

  const actualizarEnVivo = useCallback((texto: string) => {
    if (texto === enVivoRef.current) {
      return
    }

    enVivoRef.current = texto

    if (montadoRef.current) {
      setEnVivo(texto)
    }
  }, [])

  const establecerMotor = useCallback((siguiente: MotorTranscripcion) => {
    if (montadoRef.current) {
      setMotor((actual) => (actual === siguiente ? actual : siguiente))
    }
  }, [])

  const limpiarPrueba = useCallback(() => {
    const prueba = pruebaRef.current

    if (prueba?.temporizador !== null && prueba?.temporizador !== undefined) {
      window.clearTimeout(prueba.temporizador)
    }

    pruebaRef.current = null
  }, [])

  useEffect(() => {
    montadoRef.current = true

    return () => {
      montadoRef.current = false
      limpiarPrueba()
      grabacionRef.current?.cancelar()
      grabacionRef.current = null
      reconocimientoRef.current?.detener()
      reconocimientoRef.current = null

      const captura = capturaRef.current
      const motor = motorRef.current
      capturaRef.current = null
      motorRef.current = null
      void captura?.detener()
      void motor?.cancelarSesion().catch(() => undefined)
      muestrasClipRef.current = []
    }
  }, [limpiarPrueba])

  useEffect(() => {
    if (montadoRef.current) {
      setMotor((actual) => actual ?? motorInicial(esTinyAsrSoportado()))
    }
  }, [])

  const manejarSinHabla = useCallback(() => {
    grabacionRef.current = null
    modoRef.current = null
    resultadoPendienteRef.current = null
    actualizarEnVivo('')

    if (montadoRef.current) {
      setEstado('inactivo')
    }

    sinHablaRef.current?.()
    autoDetenerRef.current?.(null)
  }, [actualizarEnVivo])

  const transcribirConNavegador = useCallback(async (): Promise<string | null> => {
    try {
      const reconocimiento = iniciarReconocimientoNavegador()
      reconocimientoRef.current = reconocimiento
      const texto = normalizarTranscripcion(await reconocimiento.promesa)
      return texto.length > 0 ? texto : null
    } catch (excepcion) {
      if (montadoRef.current) {
        toast.add({
          title: 'No se pudo reconocer la voz',
          description: excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo.',
          type: 'error',
        })
      }
      return null
    } finally {
      reconocimientoRef.current = null
    }
  }, [])

  const registrarClip = useCallback((piezas: Float32Array[]) => {
    const receptor = agregarClipRef.current

    if (!receptor || piezas.length === 0) {
      return
    }

    const unido = unirPiezas(piezas)

    if (unido.length > 0) {
      receptor(unido)
    }
  }, [])

  const manejarEventosTinyAsr = useCallback(
    (eventos: EventoReconocimiento[]) => {
      const actual = estadoRecRef.current

      if (!actual) {
        return
      }

      const siguiente = aplicarEventos(actual, eventos)
      estadoRecRef.current = siguiente
      actualizarEnVivo(leerTextoReconocimiento(siguiente).completo)
    },
    [actualizarEnVivo],
  )

  const iniciarPrueba = useCallback(
    (configuracion: ConfiguracionPruebaVoz): boolean => {
      limpiarPrueba()
      const texto = normalizarTranscripcion(configuracion.texto)
      const palabras = texto.split(' ')
      const pasoMs = Math.max(50, configuracion.pasoMs ?? 350)
      const inicioMs = Math.max(0, configuracion.inicioMs ?? 150)
      const activa: PruebaActiva = {
        texto,
        palabras,
        indice: 0,
        temporizador: null,
        configuracion,
      }
      pruebaRef.current = activa
      modoRef.current = 'prueba'
      enVivoRef.current = ''
      establecerMotor(
        esMotorTranscripcion(configuracion.motor) ? configuracion.motor : MOTOR_TINYASR,
      )
      if (montadoRef.current) {
        setEnVivo('')
        setProgreso(null)
        setEstado('grabando')
      }

      const avanzar = () => {
        if (pruebaRef.current !== activa) {
          return
        }

        activa.indice = Math.min(activa.palabras.length, activa.indice + 1)
        actualizarEnVivo(activa.palabras.slice(0, activa.indice).join(' '))

        if (activa.indice < activa.palabras.length) {
          activa.temporizador = window.setTimeout(avanzar, pasoMs)
          return
        }

        const autoDetenerMs = activa.configuracion.autoDetenerMs

        if (autoDetenerMs !== undefined && autoDetenerMs >= 0) {
          activa.temporizador = window.setTimeout(() => {
            void detenerRef.current().then((textoFinal) => {
              autoDetenerRef.current?.(textoFinal)
            })
          }, autoDetenerMs)
        }
      }

      activa.temporizador = window.setTimeout(avanzar, inicioMs)
      return true
    },
    [actualizarEnVivo, establecerMotor, limpiarPrueba],
  )

  const cancelarSesionTinyAsr = useCallback(async () => {
    const motor = motorRef.current
    const captura = capturaRef.current
    motorRef.current = null
    capturaRef.current = null
    detectorRef.current = null
    estadoRecRef.current = null
    muestrasClipRef.current = []
    resultadoPendienteRef.current = null

    if (captura) {
      await captura.detener().catch(() => undefined)
    }

    if (motor) {
      await motor.cancelarSesion().catch(() => undefined)
    }
  }, [])

  const finalizarSesionTinyAsr = useCallback((): Promise<{ texto: string | null }> => {
    if (promesaFinalRef.current) {
      return promesaFinalRef.current
    }

    const motor = motorRef.current
    const captura = capturaRef.current
    motorRef.current = null
    capturaRef.current = null
    detectorRef.current = null
    modoRef.current = null

    const promesa = (async () => {
      try {
        if (captura) {
          await captura.detener()
        }

        if (motor) {
          await motor.detenerSesion()
        }
      } catch {
        // Si el motor falla al cerrar, queda el texto confirmado hasta el último evento.
      }

      const actual = estadoRecRef.current
      const lectura = actual
        ? leerTextoReconocimiento(actual)
        : { final: '', parcial: '', completo: '' }
      const texto = normalizarTranscripcion(lectura.final || lectura.completo)
      registrarClip(muestrasClipRef.current)
      muestrasClipRef.current = []
      estadoRecRef.current = null

      return { texto: texto.length > 0 ? texto : null }
    })()

    promesaFinalRef.current = promesa
    void promesa.finally(() => {
      if (promesaFinalRef.current === promesa) {
        promesaFinalRef.current = null
      }
    })

    return promesa
  }, [registrarClip])

  const dispararAutoDetencion = useCallback(() => {
    if (modoRef.current !== 'tinyasr' || autoDisparadoRef.current) {
      return
    }

    autoDisparadoRef.current = true
    const turno = turnoRef.current

    if (montadoRef.current) {
      setEstado('transcribiendo')
    }

    void finalizarSesionTinyAsr().then(({ texto }) => {
      if (turnoRef.current !== turno) {
        return
      }

      if (montadoRef.current) {
        setEstado('inactivo')
      }

      autoDetenerRef.current?.(texto)
    })
  }, [finalizarSesionTinyAsr])

  const dispararMaximo = useCallback(() => {
    if (modoRef.current !== 'tinyasr' || maxDisparadoRef.current) {
      return
    }

    maxDisparadoRef.current = true
    const turno = turnoRef.current

    if (autoDetenerRef.current) {
      if (montadoRef.current) {
        setEstado('transcribiendo')
      }

      void finalizarSesionTinyAsr().then(({ texto }) => {
        if (turnoRef.current !== turno) {
          return
        }

        if (montadoRef.current) {
          setEstado('inactivo')
        }

        autoDetenerRef.current?.(texto)
      })
      return
    }

    void finalizarSesionTinyAsr().then((resultado) => {
      if (turnoRef.current === turno) {
        resultadoPendienteRef.current = resultado
      }
    })
  }, [finalizarSesionTinyAsr])

  const procesarPiezaTinyAsr = useCallback(
    (motor: MotorTinyAsr, muestras: Float32Array) => {
      if (modoRef.current !== 'tinyasr') {
        return
      }

      const detector = detectorRef.current

      if (detector) {
        const lectura: LecturaDetector = detector.procesar(muestras)

        if (lectura.sinHabla) {
          modoRef.current = null
          void cancelarSesionTinyAsr().then(() => manejarSinHabla())
          return
        }

        if (lectura.silencio) {
          muestrasClipRef.current.push(muestras)
          motor.empujarAudio(muestras)
          dispararAutoDetencion()
          return
        }

        if (lectura.maximo) {
          muestrasClipRef.current.push(muestras)
          motor.empujarAudio(muestras)
          dispararMaximo()
          return
        }
      }

      muestrasClipRef.current.push(muestras)
      motor.empujarAudio(muestras)
    },
    [cancelarSesionTinyAsr, dispararAutoDetencion, dispararMaximo, manejarSinHabla],
  )

  const iniciarSesionTinyAsr = useCallback(
    async (motor: MotorTinyAsr, turno: number): Promise<boolean> => {
      estadoRecRef.current = crearEstadoReconocimiento()
      muestrasClipRef.current = []
      enVivoRef.current = ''
      autoDisparadoRef.current = false
      maxDisparadoRef.current = false
      resultadoPendienteRef.current = null

      if (montadoRef.current) {
        setEnVivo('')
      }

      try {
        await motor.iniciarSesion({ onEventos: manejarEventosTinyAsr })

        if (turnoRef.current !== turno) {
          await motor.cancelarSesion().catch(() => undefined)
          return false
        }

        detectorRef.current = crearDetectorSilencio({ silencioMs: silencioRef.current })
        motorRef.current = motor
        modoRef.current = 'tinyasr'
        const captura = await iniciarCapturaMicrofono({
          onPieza: (muestras) => procesarPiezaTinyAsr(motor, muestras),
        })

        if (turnoRef.current !== turno) {
          await captura.detener().catch(() => undefined)
          motorRef.current = null
          modoRef.current = null
          detectorRef.current = null
          await motor.cancelarSesion().catch(() => undefined)
          return false
        }

        capturaRef.current = captura

        if (montadoRef.current) {
          setEstado('grabando')
        }

        return true
      } catch (excepcion) {
        motorRef.current = null
        modoRef.current = null
        detectorRef.current = null
        await motor.cancelarSesion().catch(() => undefined)

        if (erroresDePermiso(excepcion)) {
          throw excepcion
        }

        return false
      }
    },
    [manejarEventosTinyAsr, procesarPiezaTinyAsr],
  )

  const iniciarRespaldo = useCallback(async (): Promise<boolean> => {
    try {
      const opcionesGrabacion: OpcionesGrabacion = {}

      if (silencioRef.current !== undefined) {
        opcionesGrabacion.silencioMs = silencioRef.current
      }

      if (autoDetenerRef.current) {
        opcionesGrabacion.onSilencio = () => {
          void detenerRef.current().then((texto) => autoDetenerRef.current?.(texto))
        }
      }

      if (sinHablaRef.current || autoDetenerRef.current) {
        opcionesGrabacion.onSinHabla = manejarSinHabla
      }

      grabacionRef.current = await iniciarGrabacion(opcionesGrabacion)
      modoRef.current = 'respaldo'
      enVivoRef.current = ''
      establecerMotor(motorInicial(false))

      if (montadoRef.current) {
        setEnVivo('')
        setProgreso(null)
        setEstado('grabando')
      }

      return true
    } catch (excepcion) {
      if (montadoRef.current) {
        toast.add({
          title: 'No se pudo usar el micrófono',
          description:
            excepcion instanceof Error ? excepcion.message : 'Revisa los permisos del navegador.',
          type: 'error',
        })
      }
      return false
    }
  }, [establecerMotor, manejarSinHabla])

  const iniciar = useCallback(async (): Promise<boolean> => {
    if (
      grabacionRef.current ||
      capturaRef.current ||
      motorRef.current ||
      iniciandoRef.current ||
      resultadoPendienteRef.current
    ) {
      return true
    }

    iniciandoRef.current = true
    turnoRef.current += 1
    const turno = turnoRef.current

    try {
      // Gancho de verificación manual: solo existe fuera del build de producción
      // y nunca se activa por sí solo; la app no lo define en ninguna pantalla.
      const prueba =
        process.env.NODE_ENV !== 'production' && typeof window !== 'undefined'
          ? window.__LINGUA_VOZ_PRUEBA__
          : undefined

      if (prueba && typeof prueba.texto === 'string' && prueba.texto.trim().length > 0) {
        return iniciarPrueba(prueba)
      }

      if (esTinyAsrSoportado()) {
        establecerMotor(motorInicial(true))

        if (montadoRef.current) {
          setEstado('cargando')
          setProgreso(null)
        }

        let motor: MotorTinyAsr | null = null

        try {
          motor = await cargarMotorTinyAsr({
            onProgreso: (fraccion) => {
              if (montadoRef.current) {
                setProgreso(fraccion)
              }
            },
          })
        } catch {
          motor = null
        }

        if (turnoRef.current !== turno) {
          return false
        }

        if (motor && (await iniciarSesionTinyAsr(motor, turno))) {
          return true
        }

        if (turnoRef.current !== turno) {
          return false
        }

        if (montadoRef.current) {
          toast.add({
            title: 'El reconocimiento en tu dispositivo no está disponible',
            description: 'Usaremos el reconocimiento en línea para esta grabación.',
            type: 'info',
          })
        }
      }

      return await iniciarRespaldo()
    } catch (excepcion) {
      if (montadoRef.current) {
        setEstado('inactivo')
        toast.add({
          title: 'No se pudo usar el micrófono',
          description:
            excepcion instanceof Error ? excepcion.message : 'Revisa los permisos del navegador.',
          type: 'error',
        })
      }
      return false
    } finally {
      iniciandoRef.current = false
    }
  }, [establecerMotor, iniciarPrueba, iniciarRespaldo, iniciarSesionTinyAsr])

  const detenerRespaldo = useCallback(async (): Promise<string | null> => {
    const grabacion = grabacionRef.current

    if (!grabacion) {
      return null
    }

    grabacionRef.current = null
    modoRef.current = null
    let blob: Blob

    try {
      blob = await grabacion.detener()
    } catch (excepcion) {
      if (montadoRef.current) {
        setEstado('inactivo')
        toast.add({
          title: 'No se pudo grabar el audio',
          description: excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo.',
          type: 'error',
        })
      }
      return null
    }

    if (montadoRef.current) {
      setEstado('transcribiendo')
    }

    let wav: Blob | null = null

    try {
      wav = await convertirAWav(blob)
    } catch {
      wav = null
    }

    if (wav) {
      try {
        registrarClip([await leerMuestrasWav(wav)])
      } catch {
        // La revisión del audio es opcional; la transcripción sigue.
      }
    }

    try {
      const texto = normalizarTranscripcion(await transcribirAudio(wav ?? blob))

      if (montadoRef.current) {
        setEstado('inactivo')
      }

      return texto.length > 0 ? texto : null
    } catch {
      establecerMotor(motorTrasRespaldo('navegador'))

      if (montadoRef.current) {
        toast.add({
          title: 'Servicio de transcripción no disponible',
          description: 'Probaremos con el reconocimiento del navegador. Habla de nuevo.',
          type: 'info',
        })
      }

      const texto = normalizarTranscripcion(await transcribirConNavegador())

      if (montadoRef.current) {
        setEstado('inactivo')
      }

      return texto.length > 0 ? texto : null
    }
  }, [establecerMotor, registrarClip, transcribirConNavegador])

  const detener = useCallback(async (): Promise<string | null> => {
    if (modoRef.current === 'prueba' && pruebaRef.current) {
      const prueba = pruebaRef.current
      limpiarPrueba()
      modoRef.current = null
      const audioMs = prueba.configuracion.audioMs ?? 0

      if (audioMs > 0) {
        registrarClip([tonoDePrueba(audioMs)])
      }

      actualizarEnVivo('')
      if (montadoRef.current) {
        setEstado('inactivo')
      }
      return prueba.texto
    }

    if (resultadoPendienteRef.current) {
      const pendiente = resultadoPendienteRef.current
      resultadoPendienteRef.current = null
      modoRef.current = null

      if (montadoRef.current) {
        setEstado('inactivo')
      }

      return pendiente.texto
    }

    if (modoRef.current === 'tinyasr' || promesaFinalRef.current) {
      if (montadoRef.current) {
        setEstado('transcribiendo')
      }

      const { texto } = await finalizarSesionTinyAsr()

      if (montadoRef.current) {
        setEstado('inactivo')
      }

      return texto
    }

    if (grabacionRef.current) {
      return detenerRespaldo()
    }

    return null
  }, [actualizarEnVivo, detenerRespaldo, finalizarSesionTinyAsr, limpiarPrueba, registrarClip])

  detenerRef.current = detener

  const cancelar = useCallback(() => {
    turnoRef.current += 1

    if (modoRef.current === 'prueba') {
      limpiarPrueba()
    }

    modoRef.current = null
    grabacionRef.current?.cancelar()
    grabacionRef.current = null
    reconocimientoRef.current?.detener()
    reconocimientoRef.current = null
    resultadoPendienteRef.current = null
    muestrasClipRef.current = []
    actualizarEnVivo('')

    if (capturaRef.current || motorRef.current) {
      void cancelarSesionTinyAsr()
    }

    if (montadoRef.current) {
      setEstado('inactivo')
    }
  }, [actualizarEnVivo, cancelarSesionTinyAsr, limpiarPrueba])

  return { estado, progreso, enVivo, motor, iniciar, detener, cancelar }
}
