'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { crearBlobWavRevision, duracionMs } from '@/lib/voz/revision-audio'

interface ValorSesionAudio {
  version: number
  duracionSegundos: number
  agregarClip: (muestras: Float32Array) => void
  descartar: () => void
  construirBlob: () => Blob | null
}

const ContextoSesionAudio = createContext<ValorSesionAudio | null>(null)

export function ProveedorSesionAudio({ children }: { children: ReactNode }) {
  const clipsRef = useRef<Float32Array[]>([])
  const [version, setVersion] = useState(0)
  const [duracionSegundos, setDuracionSegundos] = useState(0)

  useEffect(() => {
    return () => {
      clipsRef.current = []
    }
  }, [])

  const agregarClip = useCallback((muestras: Float32Array) => {
    if (muestras.length === 0) {
      return
    }

    clipsRef.current = [...clipsRef.current, new Float32Array(muestras)]
    setVersion((actual) => actual + 1)
    setDuracionSegundos((actual) => actual + duracionMs(muestras) / 1000)
  }, [])

  const descartar = useCallback(() => {
    clipsRef.current = []
    setVersion((actual) => actual + 1)
    setDuracionSegundos(0)
  }, [])

  const construirBlob = useCallback(() => {
    return crearBlobWavRevision(clipsRef.current)
  }, [])

  const valor = useMemo<ValorSesionAudio>(
    () => ({ version, duracionSegundos, agregarClip, descartar, construirBlob }),
    [version, duracionSegundos, agregarClip, descartar, construirBlob],
  )

  return <ContextoSesionAudio.Provider value={valor}>{children}</ContextoSesionAudio.Provider>
}

export function useSesionAudio(): ValorSesionAudio | null {
  return useContext(ContextoSesionAudio)
}
