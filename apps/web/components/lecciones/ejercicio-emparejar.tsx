'use client'

import type { ParEmparejar, PayloadEmparejar, ValorPares } from '@lingua/types'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import { Volume2Icon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { barajar } from '@/lib/barajado'

interface PropsEjercicioEmparejar {
  payload: PayloadEmparejar
  bloqueado: boolean
  reinicio: number
  semilla: string
  onCambio: (valor: ValorPares) => void
}

type LadoCarta = 'coreano' | 'espanol' | 'audio'

interface Carta {
  clave: string
  parId: string
  lado: LadoCarta
  texto: string
  secundario?: string
  audioTexto?: string
  etiquetaAudio?: string
}

interface LineaEmparejada {
  parId: string
  x1: number
  y1: number
  x2: number
  y2: number
}

function textoAudio(par: ParEmparejar): string {
  return par.audio ?? par.coreano
}

function construirCartas(payload: PayloadEmparejar, semilla: string) {
  const modoAudio = payload.modo === 'audio'
  const ladoIzquierda: LadoCarta = modoAudio ? 'coreano' : 'espanol'
  const ladoDerecha: LadoCarta = modoAudio ? 'audio' : 'coreano'
  const totalPares = payload.pares.length

  const izquierda: Carta[] = barajar(
    payload.pares.map((par) => ({
      clave: `${par.id}-${ladoIzquierda}`,
      parId: par.id,
      lado: ladoIzquierda,
      texto: modoAudio ? par.coreano : par.espanol,
    })),
    `${semilla}-izquierda`,
  )

  const derecha: Carta[] = barajar(
    payload.pares.map((par) =>
      modoAudio
        ? {
            clave: `${par.id}-${ladoDerecha}`,
            parId: par.id,
            lado: ladoDerecha,
            texto: '',
            audioTexto: textoAudio(par),
          }
        : {
            clave: `${par.id}-${ladoDerecha}`,
            parId: par.id,
            lado: ladoDerecha,
            texto: par.coreano,
            secundario: par.romanizacion,
          },
    ),
    `${semilla}-derecha`,
  ).map((carta, indice) =>
    modoAudio
      ? { ...carta, etiquetaAudio: `Escuchar audio ${indice + 1} de ${totalPares}` }
      : carta,
  )

  return { izquierda, derecha, modoAudio }
}

interface PropsCarta {
  carta: Carta
  bloqueado: boolean
  emparejada: boolean
  seleccionada: boolean
  conError: boolean
  reproduciendo: boolean
  escuchada: boolean
  registrarRef: (clave: string, elemento: HTMLButtonElement | null) => void
  onTocar: (clave: string) => void
}

function CartaEmparejar({
  carta,
  bloqueado,
  emparejada,
  seleccionada,
  conError,
  reproduciendo,
  escuchada,
  registrarRef,
  onTocar,
}: PropsCarta) {
  const esAudio = carta.lado === 'audio'

  return (
    <button
      ref={(elemento) => registrarRef(carta.clave, elemento)}
      type="button"
      disabled={bloqueado}
      aria-label={carta.etiquetaAudio}
      aria-pressed={seleccionada}
      onClick={() => onTocar(carta.clave)}
      className={cn(
        'flex min-h-20 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg border px-3 py-4 text-center text-sm transition-colors',
        emparejada
          ? 'border-success/50 bg-success/10 opacity-70'
          : 'border-border bg-card hover:bg-secondary/60',
        seleccionada && 'border-primary bg-primary/10',
        conError && 'border-destructive bg-destructive/10',
      )}
    >
      {esAudio ? (
        <>
          <Volume2Icon
            className={cn('size-5', reproduciendo && 'animate-pulse text-primary')}
            aria-hidden="true"
          />
          <span className="text-xs text-muted-foreground">
            {emparejada ? 'Emparejada' : escuchada ? 'Escuchar otra vez' : 'Toca para escuchar'}
          </span>
        </>
      ) : (
        <>
          <span className="font-medium">{carta.texto}</span>
          {carta.secundario ? (
            <span className="text-xs text-muted-foreground">{carta.secundario}</span>
          ) : null}
        </>
      )}
    </button>
  )
}

export function EjercicioEmparejar({
  payload,
  bloqueado,
  reinicio,
  semilla,
  onCambio,
}: PropsEjercicioEmparejar) {
  const [coincidencias, setCoincidencias] = useState<string[]>([])
  const [intentosFallidos, setIntentosFallidos] = useState(0)
  const [seleccionada, setSeleccionada] = useState<string | null>(null)
  const [clavesConError, setClavesConError] = useState<string[]>([])
  const [audioSonando, setAudioSonando] = useState<string | null>(null)
  const [escuchadas, setEscuchadas] = useState<string[]>([])
  const [lineas, setLineas] = useState<LineaEmparejada[]>([])
  const onCambioRef = useRef(onCambio)
  onCambioRef.current = onCambio

  const contenedorRef = useRef<HTMLDivElement | null>(null)
  const refsCartas = useRef(new Map<string, HTMLButtonElement>())

  const cartas = useMemo(() => construirCartas(payload, semilla), [payload, semilla])
  const todas = useMemo(
    () => [...cartas.izquierda, ...cartas.derecha],
    [cartas.izquierda, cartas.derecha],
  )

  useEffect(() => {
    setCoincidencias([])
    setIntentosFallidos(0)
    setSeleccionada(null)
    setClavesConError([])
    setEscuchadas([])
    setAudioSonando(null)
    window.speechSynthesis?.cancel()
  }, [reinicio])

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel()
    }
  }, [])

  useEffect(() => {
    if (clavesConError.length === 0) {
      return
    }

    const identificador = window.setTimeout(() => setClavesConError([]), 900)

    return () => window.clearTimeout(identificador)
  }, [clavesConError])

  const registrarRef = useCallback((clave: string, elemento: HTMLButtonElement | null) => {
    if (elemento) {
      refsCartas.current.set(clave, elemento)
      return
    }

    refsCartas.current.delete(clave)
  }, [])

  const recalcularLineas = useCallback(() => {
    const contenedor = contenedorRef.current

    if (!contenedor) {
      return
    }

    const rectContenedor = contenedor.getBoundingClientRect()
    const nuevas: LineaEmparejada[] = []

    for (const parId of coincidencias) {
      const izquierda = refsCartas.current.get(
        `${parId}-${cartas.modoAudio ? 'coreano' : 'espanol'}`,
      )
      const derecha = refsCartas.current.get(`${parId}-${cartas.modoAudio ? 'audio' : 'coreano'}`)

      if (!izquierda || !derecha) {
        continue
      }

      const rectIzquierda = izquierda.getBoundingClientRect()
      const rectDerecha = derecha.getBoundingClientRect()

      nuevas.push({
        parId,
        x1: rectIzquierda.right - rectContenedor.left,
        y1: rectIzquierda.top + rectIzquierda.height / 2 - rectContenedor.top,
        x2: rectDerecha.left - rectContenedor.left,
        y2: rectDerecha.top + rectDerecha.height / 2 - rectContenedor.top,
      })
    }

    setLineas(nuevas)
  }, [coincidencias, cartas.modoAudio])

  useEffect(() => {
    recalcularLineas()

    const contenedor = contenedorRef.current

    if (!contenedor || typeof ResizeObserver === 'undefined') {
      return
    }

    const observador = new ResizeObserver(() => recalcularLineas())
    observador.observe(contenedor)
    window.addEventListener('resize', recalcularLineas)

    return () => {
      observador.disconnect()
      window.removeEventListener('resize', recalcularLineas)
    }
  }, [recalcularLineas])

  const reproducir = useCallback((carta: Carta) => {
    if (!carta.audioTexto || typeof window === 'undefined') {
      return
    }

    if (!('speechSynthesis' in window)) {
      toast.add({
        title: 'Audio no disponible',
        description: 'Tu navegador no permite reproducir audio.',
        type: 'error',
      })
      return
    }

    window.speechSynthesis.cancel()
    const locucion = new SpeechSynthesisUtterance(carta.audioTexto)
    locucion.lang = 'ko-KR'
    locucion.onend = () => setAudioSonando((actual) => (actual === carta.clave ? null : actual))
    locucion.onerror = () => {
      setAudioSonando((actual) => (actual === carta.clave ? null : actual))
      toast.add({
        title: 'No se pudo reproducir el audio',
        description: 'Intenta de nuevo.',
        type: 'error',
      })
    }
    setAudioSonando(carta.clave)
    setEscuchadas((actual) => (actual.includes(carta.clave) ? actual : [...actual, carta.clave]))
    window.speechSynthesis.speak(locucion)
  }, [])

  const intentar = useCallback(
    (claveOrigen: string, claveDestino: string) => {
      const origen = todas.find((carta) => carta.clave === claveOrigen)
      const destino = todas.find((carta) => carta.clave === claveDestino)

      if (!origen || !destino || origen.clave === destino.clave) {
        return
      }

      if (coincidencias.includes(origen.parId) || coincidencias.includes(destino.parId)) {
        return
      }

      if (origen.parId === destino.parId) {
        const nuevas = [...coincidencias, origen.parId]
        setCoincidencias(nuevas)
        setSeleccionada(null)
        onCambioRef.current({
          tipo: 'pares',
          coincidencias: nuevas,
          intentosFallidos,
        })
        return
      }

      const nuevosIntentos = intentosFallidos + 1
      setIntentosFallidos(nuevosIntentos)
      setSeleccionada(null)
      setClavesConError([origen.clave, destino.clave])
      onCambioRef.current({
        tipo: 'pares',
        coincidencias,
        intentosFallidos: nuevosIntentos,
      })
    },
    [todas, coincidencias, intentosFallidos],
  )

  const tocarCarta = useCallback(
    (clave: string) => {
      const carta = todas.find((item) => item.clave === clave)

      if (bloqueado || !carta) {
        return
      }

      if (carta.lado === 'audio') {
        reproducir(carta)
      }

      if (coincidencias.includes(carta.parId)) {
        return
      }

      if (!seleccionada) {
        setSeleccionada(clave)
        return
      }

      const seleccionActual = todas.find((item) => item.clave === seleccionada)

      if (!seleccionActual || seleccionActual.clave === clave) {
        setSeleccionada(seleccionActual?.clave === clave ? null : clave)
        return
      }

      if (seleccionActual.lado === carta.lado) {
        setSeleccionada(clave)
        return
      }

      intentar(seleccionActual.clave, clave)
    },
    [bloqueado, todas, coincidencias, seleccionada, intentar, reproducir],
  )

  function propsCarta(carta: Carta) {
    return {
      carta,
      bloqueado,
      emparejada: coincidencias.includes(carta.parId),
      seleccionada: seleccionada === carta.clave,
      conError: clavesConError.includes(carta.clave),
      reproduciendo: audioSonando === carta.clave,
      escuchada: escuchadas.includes(carta.clave),
      registrarRef,
      onTocar: tocarCarta,
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <p className="text-center text-sm text-muted-foreground">
        {cartas.modoAudio
          ? 'Une cada tarjeta de la izquierda con su audio. Toca una tarjeta de cada lado.'
          : 'Une cada palabra coreana con su traducción. Toca una tarjeta de cada lado.'}
      </p>
      <div ref={contenedorRef} className="relative">
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full text-primary"
          aria-hidden="true"
        >
          {lineas.map((linea) => (
            <line
              key={linea.parId}
              x1={linea.x1}
              y1={linea.y1}
              x2={linea.x2}
              y2={linea.y2}
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
            />
          ))}
        </svg>
        <div className="relative grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-3">
            {cartas.izquierda.map((carta) => (
              <CartaEmparejar key={carta.clave} {...propsCarta(carta)} />
            ))}
          </div>
          <div className="flex flex-col gap-3">
            {cartas.derecha.map((carta) => (
              <CartaEmparejar key={carta.clave} {...propsCarta(carta)} />
            ))}
          </div>
        </div>
      </div>
      {clavesConError.length > 0 ? (
        <p role="status" className="text-center text-sm text-destructive">
          Esas dos no coinciden. Intenta de nuevo.
        </p>
      ) : null}
    </div>
  )
}
