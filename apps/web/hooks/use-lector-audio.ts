'use client'

import { toast } from '@lingua/ui/components/toast'
import { useCallback, useEffect, useRef, useState } from 'react'

import type { FraseAudio } from '@/lib/audio-frases'

export const PAUSAS_AUDIO = [3, 5, 8] as const

export type PausaAudio = (typeof PAUSAS_AUDIO)[number]

interface OpcionesLector {
  titulo: string
  frases: FraseAudio[]
}

export function useLectorAudio({ titulo, frases }: OpcionesLector) {
  const [indice, setIndice] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(false)
  const [pausa, setPausa] = useState<PausaAudio>(5)

  const timerRef = useRef<number | null>(null)
  const activoRef = useRef(false)
  // Token de solicitud: cada reproducción lo incrementa y los onend, onerror
  // y temporizadores viejos se ignoran si ya no es el vigente. Sin esto, el
  // cancel() previo al speak() dispara el onend de la locución anterior y se
  // programa un avance extra. Mismo patrón que los refs de cancelación del
  // reproductor de lecciones.
  const solicitudRef = useRef(0)
  const pausaRef = useRef<PausaAudio>(pausa)
  const indiceRef = useRef(0)
  const frasesRef = useRef(frases)
  pausaRef.current = pausa
  frasesRef.current = frases

  const cancelarTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const detener = useCallback(() => {
    activoRef.current = false
    solicitudRef.current += 1
    cancelarTimer()

    if (typeof window !== 'undefined') {
      window.speechSynthesis?.cancel()
    }

    setReproduciendo(false)
  }, [cancelarTimer])

  const manejarFinRef = useRef<() => void>(() => undefined)

  const reproducirEn = useCallback(
    (posicion: number) => {
      const total = frasesRef.current.length

      if (total === 0) {
        return
      }

      cancelarTimer()
      solicitudRef.current += 1
      const solicitud = solicitudRef.current
      const normalizado = ((posicion % total) + total) % total
      setIndice(normalizado)
      indiceRef.current = normalizado

      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        toast.add({
          title: 'Audio no disponible',
          description: 'Tu navegador no permite reproducir audio.',
          type: 'error',
        })
        detener()
        return
      }

      const locucion = new SpeechSynthesisUtterance(frasesRef.current[normalizado]?.coreano ?? '')
      locucion.lang = 'ko-KR'
      locucion.onend = () => {
        if (solicitudRef.current === solicitud) {
          manejarFinRef.current()
        }
      }
      locucion.onerror = () => {
        if (solicitudRef.current === solicitud) {
          setReproduciendo(false)
        }
      }
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(locucion)
      setReproduciendo(true)
    },
    [cancelarTimer, detener],
  )

  const manejarFin = useCallback(() => {
    if (!activoRef.current) {
      return
    }

    cancelarTimer()
    const solicitud = solicitudRef.current
    timerRef.current = window.setTimeout(() => {
      if (solicitudRef.current !== solicitud || !activoRef.current) {
        return
      }

      reproducirEn(indiceRef.current + 1)
    }, pausaRef.current * 1000)
  }, [cancelarTimer, reproducirEn])

  manejarFinRef.current = manejarFin

  const alternar = useCallback(() => {
    if (activoRef.current) {
      detener()
      return
    }

    activoRef.current = true
    reproducirEn(indiceRef.current)
  }, [detener, reproducirEn])

  const siguiente = useCallback(() => {
    activoRef.current = true
    reproducirEn(indiceRef.current + 1)
  }, [reproducirEn])

  const anterior = useCallback(() => {
    activoRef.current = true
    reproducirEn(indiceRef.current - 1)
  }, [reproducirEn])

  useEffect(() => {
    return () => {
      activoRef.current = false
      solicitudRef.current += 1

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }

      window.speechSynthesis?.cancel()
    }
  }, [])

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return
    }

    if ('MediaMetadata' in window) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: titulo,
        artist: 'Lingua',
        album: 'Modo solo escuchar',
        artwork: [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
      })
    }

    const registrar = (accion: MediaSessionAction, manejador: (() => void) | null) => {
      try {
        navigator.mediaSession.setActionHandler(accion, manejador)
      } catch {
        // El navegador no admite esta acción.
      }
    }

    registrar('play', () => {
      activoRef.current = true
      reproducirEn(indiceRef.current)
    })
    registrar('pause', () => detener())
    registrar('previoustrack', anterior)
    registrar('nexttrack', siguiente)

    return () => {
      registrar('play', null)
      registrar('pause', null)
      registrar('previoustrack', null)
      registrar('nexttrack', null)
    }
  }, [titulo, reproducirEn, detener, anterior, siguiente])

  return {
    indice,
    reproduciendo,
    pausa,
    setPausa,
    alternar,
    siguiente,
    anterior,
    detener,
    total: frases.length,
  }
}
