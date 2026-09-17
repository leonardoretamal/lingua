'use client'

import type { ParEmparejar, PayloadEmparejar, ValorPares } from '@lingua/types'
import { cn } from '@lingua/ui/lib/utils'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useArrastrable, useZonaSoltar, type DatosArrastre } from '@/hooks/use-arrastrable'

interface PropsEjercicioEmparejar {
  payload: PayloadEmparejar
  bloqueado: boolean
  reinicio: number
  onCambio: (valor: ValorPares) => void
}

interface Carta {
  clave: string
  parId: string
  texto: string
  secundario?: string
}

function claveOrden(texto: string): number {
  let suma = 0

  for (let indice = 0; indice < texto.length; indice += 1) {
    suma = (suma * 31 + texto.charCodeAt(indice)) % 100000
  }

  return suma
}

interface PropsCarta {
  carta: Carta
  bloqueado: boolean
  emparejada: boolean
  seleccionada: boolean
  conError: boolean
  onTocar: (clave: string) => void
  onSoltar: (origen: string, destino: string) => void
}

function CartaEmparejar({
  carta,
  bloqueado,
  emparejada,
  seleccionada,
  conError,
  onTocar,
  onSoltar,
}: PropsCarta) {
  const { ref, arrastrando } = useArrastrable<HTMLButtonElement>({
    id: carta.clave,
    tipo: 'carta',
  })

  const alSoltar = useCallback(
    (datos: DatosArrastre) => {
      if (datos.tipo === 'carta' && datos.id) {
        onSoltar(datos.id, carta.clave)
      }
    },
    [onSoltar, carta.clave],
  )

  const zona = useZonaSoltar<HTMLButtonElement>(alSoltar)

  function asignarRef(elemento: HTMLButtonElement | null) {
    ref.current = elemento
    zona.ref.current = elemento
  }

  return (
    <button
      ref={asignarRef}
      type="button"
      disabled={bloqueado || emparejada}
      onClick={() => onTocar(carta.clave)}
      className={cn(
        'flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg border px-3 py-4 text-center text-sm transition-colors',
        emparejada
          ? 'border-success/50 bg-success/10 opacity-70'
          : 'border-border bg-card hover:bg-secondary/60',
        seleccionada && 'border-primary bg-primary/10',
        conError && 'border-destructive bg-destructive/10',
        zona.sobreZona && 'border-primary bg-primary/5',
        arrastrando && 'opacity-50',
      )}
    >
      <span className="font-medium">{carta.texto}</span>
      {carta.secundario ? (
        <span className="text-xs text-muted-foreground">{carta.secundario}</span>
      ) : null}
    </button>
  )
}

export function EjercicioEmparejar({
  payload,
  bloqueado,
  reinicio,
  onCambio,
}: PropsEjercicioEmparejar) {
  const [coincidencias, setCoincidencias] = useState<string[]>([])
  const [intentosFallidos, setIntentosFallidos] = useState(0)
  const [seleccionada, setSeleccionada] = useState<string | null>(null)
  const [clavesConError, setClavesConError] = useState<string[]>([])
  const onCambioRef = useRef(onCambio)
  onCambioRef.current = onCambio

  const cartas = useMemo(() => {
    const base: Carta[] = payload.pares.flatMap((par: ParEmparejar) => [
      {
        clave: `${par.id}-ko`,
        parId: par.id,
        texto: par.coreano,
        secundario: par.romanizacion,
      },
      { clave: `${par.id}-es`, parId: par.id, texto: par.espanol },
    ])

    return [...base].sort((a, b) => claveOrden(a.clave) - claveOrden(b.clave))
  }, [payload.pares])

  useEffect(() => {
    setCoincidencias([])
    setIntentosFallidos(0)
    setSeleccionada(null)
    setClavesConError([])
  }, [reinicio])

  useEffect(() => {
    if (clavesConError.length === 0) {
      return
    }

    const identificador = window.setTimeout(() => setClavesConError([]), 900)

    return () => window.clearTimeout(identificador)
  }, [clavesConError])

  const intentar = useCallback(
    (claveOrigen: string, claveDestino: string) => {
      const origen = cartas.find((carta) => carta.clave === claveOrigen)
      const destino = cartas.find((carta) => carta.clave === claveDestino)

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
    [cartas, coincidencias, intentosFallidos],
  )

  const tocarCarta = useCallback(
    (clave: string) => {
      const carta = cartas.find((item) => item.clave === clave)

      if (bloqueado || !carta || coincidencias.includes(carta.parId)) {
        return
      }

      if (!seleccionada) {
        setSeleccionada(clave)
        return
      }

      intentar(seleccionada, clave)
    },
    [bloqueado, cartas, coincidencias, seleccionada, intentar],
  )

  const soltarCarta = useCallback(
    (origen: string, destino: string) => {
      if (!bloqueado) {
        intentar(origen, destino)
      }
    },
    [bloqueado, intentar],
  )

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <p className="text-center text-sm text-muted-foreground">
        Toca o arrastra cada palabra coreana con su traducción
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cartas.map((carta) => (
          <CartaEmparejar
            key={carta.clave}
            carta={carta}
            bloqueado={bloqueado}
            emparejada={coincidencias.includes(carta.parId)}
            seleccionada={seleccionada === carta.clave}
            conError={clavesConError.includes(carta.clave)}
            onTocar={tocarCarta}
            onSoltar={soltarCarta}
          />
        ))}
      </div>
      {clavesConError.length > 0 ? (
        <p role="status" className="text-center text-sm text-destructive">
          Esas dos no coinciden. Intenta de nuevo.
        </p>
      ) : null}
    </div>
  )
}
