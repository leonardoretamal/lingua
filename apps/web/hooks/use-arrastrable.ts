'use client'

import { draggable, dropTargetForElements } from '@atlaskit/pragmatic-drag-and-drop/element/adapter'
import { useEffect, useRef, useState } from 'react'

export interface DatosArrastre {
  [clave: string]: unknown
  id?: string
  tipo?: string
}

function leerDatos(datos: Record<string | symbol, unknown>): DatosArrastre {
  return {
    id: typeof datos.id === 'string' ? datos.id : undefined,
    tipo: typeof datos.tipo === 'string' ? datos.tipo : undefined,
  }
}

export function useArrastrable<Elemento extends HTMLElement>(datos: DatosArrastre) {
  const ref = useRef<Elemento | null>(null)
  const [arrastrando, setArrastrando] = useState(false)
  const datosRef = useRef(datos)
  datosRef.current = datos

  useEffect(() => {
    const elemento = ref.current

    if (!elemento) {
      return
    }

    return draggable({
      element: elemento,
      getInitialData: () => datosRef.current,
      onDragStart: () => setArrastrando(true),
      onDrop: () => setArrastrando(false),
    })
  }, [])

  return { ref, arrastrando }
}

export function useZonaSoltar<Elemento extends HTMLElement>(
  alSoltar: (datos: DatosArrastre) => void,
) {
  const ref = useRef<Elemento | null>(null)
  const [sobreZona, setSobreZona] = useState(false)
  const alSoltarRef = useRef(alSoltar)
  alSoltarRef.current = alSoltar

  useEffect(() => {
    const elemento = ref.current

    if (!elemento) {
      return
    }

    return dropTargetForElements({
      element: elemento,
      onDragEnter: () => setSobreZona(true),
      onDragLeave: () => setSobreZona(false),
      onDrop: ({ source }) => {
        setSobreZona(false)
        alSoltarRef.current(leerDatos(source.data))
      },
    })
  }, [])

  return { ref, sobreZona }
}
