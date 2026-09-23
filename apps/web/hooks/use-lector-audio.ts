'use client'

import type { MotorVoz } from '@lingua/types'
import { toast } from '@lingua/ui/components/toast'
import { useCallback, useEffect, useRef, useState } from 'react'

import type { FraseAudio } from '@/lib/audio-frases'
import { sintetizarAudio } from '@/lib/ia/cliente'

export const PAUSAS_AUDIO = [3, 5, 8] as const

export type PausaAudio = (typeof PAUSAS_AUDIO)[number]

interface OpcionesLector {
  titulo: string
  frases: FraseAudio[]
}

export function useLectorAudio({ titulo, frases }: OpcionesLector) {
  const [indice, setIndice] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [motor, setMotor] = useState<MotorVoz>('gemini')
  const [pausa, setPausa] = useState<PausaAudio>(5)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const urlsRef = useRef<Map<number, string>>(new Map())
  const timerRef = useRef<number | null>(null)
  const activoRef = useRef(false)
  const pausaRef = useRef<PausaAudio>(pausa)
  const indiceRef = useRef(0)
  const solicitudRef = useRef(0)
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
    audioRef.current?.pause()

    if (typeof window !== 'undefined') {
      window.speechSynthesis?.cancel()
    }

    setReproduciendo(false)
  }, [cancelarTimer])

  const cargarFrase = useCallback(async (posicion: number): Promise<string | null> => {
    const existente = urlsRef.current.get(posicion)

    if (existente) {
      return existente
    }

    const frase = frasesRef.current[posicion]

    if (!frase) {
      return null
    }

    const resultado = await sintetizarAudio(frase.coreano)

    if (!resultado) {
      return null
    }

    urlsRef.current.set(posicion, resultado.url)
    return resultado.url
  }, [])

  const manejarFinRef = useRef<() => void>(() => undefined)

  const reproducirEn = useCallback(
    async (posicion: number) => {
      const total = frasesRef.current.length

      if (total === 0) {
        return
      }

      const solicitud = solicitudRef.current + 1
      solicitudRef.current = solicitud

      cancelarTimer()
      const normalizado = ((posicion % total) + total) % total
      setIndice(normalizado)
      indiceRef.current = normalizado

      const frase = frasesRef.current[normalizado]
      const esCaracterSuelto = frase ? [...frase.coreano.replace(/\s+/g, '')].length <= 1 : false

      setCargando(true)
      const url = esCaracterSuelto ? null : await cargarFrase(normalizado)
      setCargando(false)

      if (!activoRef.current || solicitud !== solicitudRef.current) {
        return
      }

      if (url && audioRef.current) {
        setMotor('gemini')
        const audio = audioRef.current
        audio.pause()
        audio.src = url
        audio.onended = () => manejarFinRef.current()
        window.speechSynthesis?.cancel()

        try {
          await audio.play()
          setReproduciendo(true)
        } catch {
          setReproduciendo(false)
        }

        void cargarFrase((normalizado + 1) % total)
        return
      }

      if (!('speechSynthesis' in window)) {
        toast.add({
          title: 'Audio no disponible',
          description: 'Tu navegador no permite reproducir audio.',
          type: 'error',
        })
        detener()
        return
      }

      setMotor('navegador')
      const locucion = new SpeechSynthesisUtterance(frasesRef.current[normalizado]?.coreano ?? '')
      locucion.lang = 'ko-KR'
      locucion.onend = () => manejarFinRef.current()
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(locucion)
      setReproduciendo(true)
    },
    [cancelarTimer, cargarFrase, detener],
  )

  const manejarFin = useCallback(() => {
    if (!activoRef.current) {
      return
    }

    cancelarTimer()
    timerRef.current = window.setTimeout(() => {
      void reproducirEn(indiceRef.current + 1)
    }, pausaRef.current * 1000)
  }, [cancelarTimer, reproducirEn])

  manejarFinRef.current = manejarFin

  const alternar = useCallback(() => {
    if (activoRef.current) {
      detener()
      return
    }

    activoRef.current = true
    void reproducirEn(indiceRef.current)
  }, [detener, reproducirEn])

  const siguiente = useCallback(() => {
    activoRef.current = true
    void reproducirEn(indiceRef.current + 1)
  }, [reproducirEn])

  const anterior = useCallback(() => {
    activoRef.current = true
    void reproducirEn(indiceRef.current - 1)
  }, [reproducirEn])

  useEffect(() => {
    const audio = new Audio()
    audioRef.current = audio
    const urls = urlsRef.current

    return () => {
      activoRef.current = false
      audio.pause()

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }

      window.speechSynthesis?.cancel()

      for (const url of urls.values()) {
        URL.revokeObjectURL(url)
      }

      urls.clear()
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
      void reproducirEn(indiceRef.current)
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
    cargando,
    motor,
    pausa,
    setPausa,
    alternar,
    siguiente,
    anterior,
    detener,
    total: frases.length,
  }
}
