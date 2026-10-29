'use client'

import { toast } from '@lingua/ui/components/toast'
import { useCallback, useEffect, useRef, useState } from 'react'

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

export type EstadoTranscripcion = 'inactivo' | 'grabando' | 'transcribiendo'

export interface OpcionesTranscripcion {
  onAutoDetener?: (texto: string | null) => void
  onSinHabla?: () => void
  silencioMs?: number
}

export function useTranscripcion(opciones: OpcionesTranscripcion = {}) {
  const [estado, setEstado] = useState<EstadoTranscripcion>('inactivo')
  const grabacionRef = useRef<GrabacionEnCurso | null>(null)
  const reconocimientoRef = useRef<ReconocimientoEnCurso | null>(null)
  const iniciandoRef = useRef(false)
  const montadoRef = useRef(true)
  const autoDetenerRef = useRef(opciones.onAutoDetener)
  autoDetenerRef.current = opciones.onAutoDetener
  const sinHablaRef = useRef(opciones.onSinHabla)
  sinHablaRef.current = opciones.onSinHabla
  const silencioRef = useRef(opciones.silencioMs)
  silencioRef.current = opciones.silencioMs
  const detenerRef = useRef<() => Promise<string | null>>(async () => null)

  useEffect(() => {
    montadoRef.current = true

    return () => {
      montadoRef.current = false
      grabacionRef.current?.cancelar()
      grabacionRef.current = null
      reconocimientoRef.current?.detener()
      reconocimientoRef.current = null
    }
  }, [])

  const manejarSinHabla = useCallback(() => {
    grabacionRef.current = null

    if (montadoRef.current) {
      setEstado('inactivo')
    }

    sinHablaRef.current?.()
    autoDetenerRef.current?.(null)
  }, [])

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

  const iniciar = useCallback(async (): Promise<boolean> => {
    if (grabacionRef.current || iniciandoRef.current) {
      return true
    }

    iniciandoRef.current = true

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

      if (montadoRef.current) {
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
    } finally {
      iniciandoRef.current = false
    }
  }, [manejarSinHabla])

  const detener = useCallback(async (): Promise<string | null> => {
    const grabacion = grabacionRef.current

    if (!grabacion) {
      return null
    }

    grabacionRef.current = null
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

    try {
      let archivo = blob

      try {
        archivo = await convertirAWav(blob)
      } catch {
        archivo = blob
      }

      const texto = normalizarTranscripcion(await transcribirAudio(archivo))

      if (montadoRef.current) {
        setEstado('inactivo')
      }

      return texto.length > 0 ? texto : null
    } catch {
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
  }, [transcribirConNavegador])

  detenerRef.current = detener

  const cancelar = useCallback(() => {
    grabacionRef.current?.cancelar()
    grabacionRef.current = null
    reconocimientoRef.current?.detener()
    reconocimientoRef.current = null
    setEstado('inactivo')
  }, [])

  return { estado, iniciar, detener, cancelar }
}
