'use client'

import { toast } from '@lingua/ui/components/toast'
import { useEffect, useRef, useState } from 'react'

import { dividirFraseEnFragmentos } from '@/lib/audio-fragmentos'
import type { FraseAudio } from '@/lib/audio-frases'

export const PAUSAS_AUDIO = [3, 5, 8] as const

export type PausaAudio = (typeof PAUSAS_AUDIO)[number]

export const REPETICIONES_AUDIO = [1, 2, 3] as const

export type RepeticionesAudio = (typeof REPETICIONES_AUDIO)[number]

export const VELOCIDADES_AUDIO = [0.75, 0.9, 1] as const

export type VelocidadAudio = (typeof VELOCIDADES_AUDIO)[number]

export type EstadoVozAudio = 'cargando' | 'lista' | 'sin-coreana' | 'sin-soporte'

interface OpcionesLector {
  titulo: string
  frases: FraseAudio[]
}

// voice.name no es unico y cambia de idioma segun el sistema: la identidad
// estable de una voz es su voiceURI.
function elegirVoz(
  lista: readonly SpeechSynthesisVoice[],
  uriPreferida: string | null,
): SpeechSynthesisVoice | null {
  const coreanas = lista.filter((voz) => voz.lang.toLowerCase().startsWith('ko'))

  if (coreanas.length === 0) {
    return null
  }

  if (uriPreferida) {
    const elegida = coreanas.find((voz) => voz.voiceURI === uriPreferida)

    if (elegida) {
      return elegida
    }
  }

  const surcoreana = coreanas.find((voz) => voz.lang.toLowerCase().replace('_', '-') === 'ko-kr')

  return surcoreana ?? coreanas[0] ?? null
}

// En shadowing la repeticion no puede encadenarse sin aire: la pausa crece con
// la longitud de la frase para que la persona alcance a repetirla.
function pausaProporcional(texto: string): number {
  return Math.min(6000, Math.max(900, texto.length * 130))
}

export function useLectorAudio({ titulo, frases }: OpcionesLector) {
  const [indice, setIndice] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(false)
  const [pausa, setPausa] = useState<PausaAudio>(5)
  const [repeticiones, setRepeticiones] = useState<RepeticionesAudio>(1)
  const [velocidad, setVelocidad] = useState<VelocidadAudio>(1)
  const [repeticionActual, setRepeticionActual] = useState(1)
  const [estadoVoz, setEstadoVoz] = useState<EstadoVozAudio>('cargando')
  const [nombreVoz, setNombreVoz] = useState<string | null>(null)

  const timerRef = useRef<number | null>(null)
  const activoRef = useRef(false)
  // Token de solicitud: cada reproducción lo incrementa y los onend, onerror
  // y temporizadores viejos se ignoran si ya no es el vigente. Sin esto, el
  // cancel() previo al speak() dispara el onend de la locución anterior y se
  // programa un avance extra.
  const solicitudRef = useRef(0)
  const pausaRef = useRef<PausaAudio>(pausa)
  const indiceRef = useRef(0)
  const frasesRef = useRef(frases)
  const repeticionesRef = useRef<RepeticionesAudio>(repeticiones)
  const velocidadRef = useRef<VelocidadAudio>(velocidad)
  const repeticionRef = useRef(1)
  const vozUriRef = useRef<string | null>(null)
  pausaRef.current = pausa
  frasesRef.current = frases
  repeticionesRef.current = repeticiones
  velocidadRef.current = velocidad

  const hablarFragmentoRef = useRef<
    (
      fragmentos: string[],
      posicion: number,
      texto: string,
      solicitud: number,
      repeticion: number,
    ) => void
  >(() => undefined)
  const hablarFraseRef = useRef<(posicion: number, solicitud: number, repeticion: number) => void>(
    () => undefined,
  )
  const finLocucionRef = useRef<(texto: string, solicitud: number, repeticion: number) => void>(
    () => undefined,
  )

  function cancelarTimer() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  function resolverVoz(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return null
    }

    const voz = elegirVoz(window.speechSynthesis.getVoices(), vozUriRef.current)

    if (voz) {
      vozUriRef.current = voz.voiceURI
    }

    return voz
  }

  function hablarFragmento(
    fragmentos: string[],
    posicion: number,
    texto: string,
    solicitud: number,
    repeticion: number,
  ) {
    const sintesis = window.speechSynthesis
    const fragmento = fragmentos[posicion] ?? ''

    if (!fragmento) {
      finLocucionRef.current(texto, solicitud, repeticion)
      return
    }

    const locucion = new SpeechSynthesisUtterance(fragmento)
    const voz = resolverVoz()
    locucion.lang = voz?.lang ?? 'ko-KR'
    locucion.rate = velocidadRef.current

    if (voz) {
      locucion.voice = voz
    }

    locucion.onend = () => {
      if (solicitudRef.current !== solicitud) {
        return
      }

      if (posicion + 1 < fragmentos.length) {
        hablarFragmentoRef.current(fragmentos, posicion + 1, texto, solicitud, repeticion)
        return
      }

      finLocucionRef.current(texto, solicitud, repeticion)
    }
    locucion.onerror = (evento) => {
      if (solicitudRef.current !== solicitud) {
        return
      }

      // cancel() deja un error "interrupted" o "canceled" en la locucion
      // anterior: no es una falla real y no debe cortar la sesion.
      if (evento.error === 'interrupted' || evento.error === 'canceled') {
        return
      }

      activoRef.current = false
      setReproduciendo(false)
    }

    sintesis.speak(locucion)
  }

  function hablarFrase(posicion: number, solicitud: number, repeticion: number) {
    const texto = frasesRef.current[posicion]?.coreano ?? ''
    const fragmentos = dividirFraseEnFragmentos(texto)

    if (fragmentos.length === 0) {
      finLocucionRef.current(texto, solicitud, repeticion)
      return
    }

    hablarFragmentoRef.current(fragmentos, 0, texto, solicitud, repeticion)
  }

  function finLocucion(texto: string, solicitud: number, repeticion: number) {
    if (!activoRef.current) {
      return
    }

    cancelarTimer()

    if (repeticion < repeticionesRef.current) {
      const espera = pausaProporcional(texto)
      timerRef.current = window.setTimeout(() => {
        if (solicitudRef.current !== solicitud || !activoRef.current) {
          return
        }

        const siguienteRepeticion = repeticion + 1
        repeticionRef.current = siguienteRepeticion
        setRepeticionActual(siguienteRepeticion)
        hablarFraseRef.current(indiceRef.current, solicitud, siguienteRepeticion)
      }, espera)
      return
    }

    timerRef.current = window.setTimeout(() => {
      if (solicitudRef.current !== solicitud || !activoRef.current) {
        return
      }

      iniciarEn(indiceRef.current + 1)
    }, pausaRef.current * 1000)
  }

  function iniciarEn(posicion: number) {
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

    window.speechSynthesis.cancel()
    repeticionRef.current = 1
    setRepeticionActual(1)
    hablarFraseRef.current(normalizado, solicitud, 1)
    setReproduciendo(true)
  }

  hablarFragmentoRef.current = hablarFragmento
  hablarFraseRef.current = hablarFrase
  finLocucionRef.current = finLocucion

  function detener() {
    activoRef.current = false
    solicitudRef.current += 1
    cancelarTimer()

    if (typeof window !== 'undefined') {
      window.speechSynthesis?.cancel()
    }

    repeticionRef.current = 1
    setRepeticionActual(1)
    setReproduciendo(false)
  }

  function iniciar() {
    activoRef.current = true
    iniciarEn(indiceRef.current)
  }

  function alternar() {
    if (activoRef.current) {
      detener()
      return
    }

    iniciar()
  }

  function siguiente() {
    activoRef.current = true
    iniciarEn(indiceRef.current + 1)
  }

  function anterior() {
    activoRef.current = true
    iniciarEn(indiceRef.current - 1)
  }

  const accionesRef = useRef({ iniciar, detener, siguiente, anterior })
  accionesRef.current = { iniciar, detener, siguiente, anterior }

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
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setEstadoVoz('sin-soporte')
      return
    }

    const sintesis = window.speechSynthesis

    function cargarVoces() {
      const lista = sintesis.getVoices()
      const voz = elegirVoz(lista, vozUriRef.current)

      if (voz) {
        vozUriRef.current = voz.voiceURI
        setNombreVoz(voz.name)
        setEstadoVoz('lista')
        return
      }

      if (lista.length > 0) {
        setNombreVoz(null)
        setEstadoVoz('sin-coreana')
      }
    }

    cargarVoces()

    // Safari no admite addEventListener en speechSynthesis.
    if (typeof sintesis.addEventListener === 'function') {
      sintesis.addEventListener('voiceschanged', cargarVoces)
      return () => sintesis.removeEventListener('voiceschanged', cargarVoces)
    }

    sintesis.onvoiceschanged = cargarVoces

    return () => {
      if (sintesis.onvoiceschanged === cargarVoces) {
        sintesis.onvoiceschanged = null
      }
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
  }, [titulo])

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return
    }

    const registrar = (accion: MediaSessionAction, manejador: (() => void) | null) => {
      try {
        navigator.mediaSession.setActionHandler(accion, manejador)
      } catch {
        // El navegador no admite esta acción.
      }
    }

    registrar('play', () => accionesRef.current.iniciar())
    registrar('pause', () => accionesRef.current.detener())
    registrar('previoustrack', () => accionesRef.current.anterior())
    registrar('nexttrack', () => accionesRef.current.siguiente())
    registrar('seekbackward', () => accionesRef.current.anterior())
    registrar('seekforward', () => accionesRef.current.siguiente())

    return () => {
      registrar('play', null)
      registrar('pause', null)
      registrar('previoustrack', null)
      registrar('nexttrack', null)
      registrar('seekbackward', null)
      registrar('seekforward', null)
    }
  }, [])

  return {
    indice,
    reproduciendo,
    pausa,
    setPausa,
    repeticiones,
    setRepeticiones,
    velocidad,
    setVelocidad,
    repeticionActual,
    estadoVoz,
    nombreVoz,
    alternar,
    siguiente,
    anterior,
    detener,
    total: frases.length,
  }
}
