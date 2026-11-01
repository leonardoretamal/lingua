'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

const CLAVE_SCROLL = 'lingua:scroll'
const CLAVE_FOCO = 'lingua:foco'
const MAXIMO = 30

type MapaScroll = Record<string, number>
type MapaFoco = Record<string, string>

let volviendoAtras = false

function leerMapa<T extends object>(clave: string): T {
  if (typeof window === 'undefined') {
    return {} as T
  }

  try {
    const crudo = window.sessionStorage.getItem(clave)
    const mapa = crudo ? (JSON.parse(crudo) as T) : ({} as T)

    return typeof mapa === 'object' && mapa !== null ? mapa : ({} as T)
  } catch {
    return {} as T
  }
}

function escribirMapa(clave: string, mapa: object) {
  try {
    const entradas = Object.entries(mapa).slice(-MAXIMO)
    window.sessionStorage.setItem(clave, JSON.stringify(Object.fromEntries(entradas)))
  } catch {
    // Si el navegador bloquea el almacenamiento, no se restaura y no se rompe nada.
  }
}

function identificadorDe(elemento: Element | null): string | undefined {
  if (!(elemento instanceof HTMLElement)) {
    return undefined
  }

  return elemento.id || elemento.dataset.foco || undefined
}

export function RestaurarScroll() {
  const ruta = usePathname()

  useEffect(() => {
    const alVolver = () => {
      volviendoAtras = true
    }

    window.addEventListener('popstate', alVolver)

    return () => window.removeEventListener('popstate', alVolver)
  }, [])

  useEffect(() => {
    let pendiente = false
    let temporizadorCero: ReturnType<typeof setTimeout> | undefined

    const guardar = () => {
      pendiente = false
      const mapa = leerMapa<MapaScroll>(CLAVE_SCROLL)
      mapa[ruta] = window.scrollY
      escribirMapa(CLAVE_SCROLL, mapa)
    }

    const alDesplazar = () => {
      clearTimeout(temporizadorCero)

      if (window.scrollY === 0) {
        temporizadorCero = setTimeout(guardar, 250)
        return
      }

      if (pendiente) {
        return
      }

      pendiente = true
      requestAnimationFrame(guardar)
    }

    window.addEventListener('scroll', alDesplazar, { passive: true })

    return () => {
      window.removeEventListener('scroll', alDesplazar)
      clearTimeout(temporizadorCero)
    }
  }, [ruta])

  useEffect(() => {
    const alEnfocar = (evento: FocusEvent) => {
      const identificador = identificadorDe(evento.target as Element | null)

      if (!identificador) {
        return
      }

      const mapa = leerMapa<MapaFoco>(CLAVE_FOCO)
      mapa[ruta] = identificador
      escribirMapa(CLAVE_FOCO, mapa)
    }

    window.addEventListener('focusin', alEnfocar)

    return () => window.removeEventListener('focusin', alEnfocar)
  }, [ruta])

  useEffect(() => {
    if (!volviendoAtras) {
      return
    }

    volviendoAtras = false
    const destino = leerMapa<MapaScroll>(CLAVE_SCROLL)[ruta]
    const foco = leerMapa<MapaFoco>(CLAVE_FOCO)[ruta]
    let intentos = 0
    let temporizador = setTimeout(intentar, 0)

    function intentar() {
      if (typeof destino === 'number' && destino > 0) {
        window.scrollTo(0, destino)
      }

      if (foco) {
        document.getElementById(foco)?.focus({ preventScroll: true })
      }

      const scrollPendiente =
        typeof destino === 'number' && destino > 0 && Math.abs(window.scrollY - destino) > 2
      const focoPendiente = Boolean(foco) && document.activeElement?.id !== foco

      if ((scrollPendiente || focoPendiente) && intentos < 12) {
        intentos += 1
        temporizador = setTimeout(intentar, 120)
      }
    }

    return () => clearTimeout(temporizador)
  }, [ruta])

  return null
}
