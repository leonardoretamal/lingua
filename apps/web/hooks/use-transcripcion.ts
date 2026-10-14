'use client'

import { toast } from '@lingua/ui/components/toast'
import { useCallback, useEffect, useRef, useState } from 'react'

import {
  convertirAWav,
  iniciarGrabacion,
  iniciarReconocimientoNavegador,
  type GrabacionEnCurso,
  type ReconocimientoEnCurso,
} from '@/lib/ia/audio'
import { transcribirAudio } from '@/lib/ia/cliente'

export type EstadoTranscripcion = 'inactivo' | 'grabando' | 'transcribiendo'

export interface OpcionesTranscripcion {
  onAutoDetener?: (texto: string | null) => void
  silencioMs?: number
}

export function useTranscripcion(opciones: OpcionesTranscripcion = {}) {
  const [estado, setEstado] = useState<EstadoTranscripcion>('inactivo')
  const grabacionRef = useRef<GrabacionEnCurso | null>(null)
  const reconocimientoRef = useRef<ReconocimientoEnCurso | null>(null)
  const montadoRef = useRef(true)
  const autoDetenerRef = useRef(opciones.onAutoDetener)
  autoDetenerRef.current = opciones.onAutoDetener
  const silencioRef = useRef(opciones.silencioMs)
  silencioRef.current = opciones.silencioMs
  const detenerRef = useRef<() => Promise<string | null>>(async () => null)

  useEffect(() => {
    montadoRef.current = true

    return () => {
      montadoRef.current = false
      grabacionRef.current?.cancelar()
      reconocimientoRef.current?.detener()
    }
  }, [])

  const iniciar = useCallback(async (): Promise<boolean> => {
    if (grabacionRef.current) {
      return true
    }

    try {
      const conSilencio =
        silencioRef.current === undefined ? {} : { silencioMs: silencioRef.current }
      grabacionRef.current = await iniciarGrabacion(
        autoDetenerRef.current
          ? {
              ...conSilencio,
              onSilencio: () => {
                void detenerRef.current().then((texto) => autoDetenerRef.current?.(texto))
              },
            }
          : conSilencio,
      )
      setEstado('grabando')
      return true
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo usar el micrófono',
        description:
          excepcion instanceof Error ? excepcion.message : 'Revisa los permisos del navegador.',
        type: 'error',
      })
      return false
    }
  }, [])

  const transcribirConNavegador = useCallback(async (): Promise<string | null> => {
    try {
      const reconocimiento = iniciarReconocimientoNavegador()
      reconocimientoRef.current = reconocimiento
      return await reconocimiento.promesa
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
      setEstado('inactivo')
      toast.add({
        title: 'No se pudo grabar el audio',
        description: excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo.',
        type: 'error',
      })
      return null
    }

    setEstado('transcribiendo')

    try {
      let archivo = blob

      try {
        archivo = await convertirAWav(blob)
      } catch {
        archivo = blob
      }

      const texto = await transcribirAudio(archivo)

      if (montadoRef.current) {
        setEstado('inactivo')
      }

      return texto
    } catch {
      if (montadoRef.current) {
        toast.add({
          title: 'Servicio de transcripción no disponible',
          description: 'Probaremos con el reconocimiento del navegador. Habla de nuevo.',
          type: 'info',
        })
      }

      const texto = await transcribirConNavegador()

      if (montadoRef.current) {
        setEstado('inactivo')
      }

      return texto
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
