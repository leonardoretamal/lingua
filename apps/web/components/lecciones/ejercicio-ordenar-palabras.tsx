'use client'

import type { PayloadOrdenarPalabras, ValorOrden } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { cn } from '@lingua/ui/lib/utils'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useArrastrable, useZonaSoltar, type DatosArrastre } from '@/hooks/use-arrastrable'

interface PropsEjercicioOrdenarPalabras {
  payload: PayloadOrdenarPalabras
  bloqueado: boolean
  reinicio: number
  onCambio: (valor: ValorOrden) => void
}

function claveOrden(texto: string): number {
  let suma = 0

  for (let indice = 0; indice < texto.length; indice += 1) {
    suma = (suma * 31 + texto.charCodeAt(indice)) % 100000
  }

  return suma
}

interface PropsPalabra {
  texto: string
  indice: number
  bloqueado: boolean
  enRespuesta: boolean
  onQuitar: (indice: number) => void
  onAgregar: (indice: number) => void
}

function Palabra({ texto, indice, bloqueado, enRespuesta, onQuitar, onAgregar }: PropsPalabra) {
  const { ref, arrastrando } = useArrastrable<HTMLButtonElement>({
    id: String(indice),
    tipo: enRespuesta ? 'respuesta' : 'banco',
  })

  return (
    <button
      ref={ref}
      type="button"
      disabled={bloqueado}
      onClick={() => (enRespuesta ? onQuitar(indice) : onAgregar(indice))}
      className={cn(
        'cursor-grab rounded-2xl border px-4 py-2.5 text-sm font-medium shadow-flotante transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 enabled:hover:-translate-y-0.5 enabled:hover:shadow-elevada enabled:active:scale-[0.98] active:cursor-grabbing',
        enRespuesta ? 'border-primary/40 bg-primary/10' : 'border-border bg-card',
        arrastrando && 'opacity-50',
        bloqueado && 'opacity-60',
      )}
    >
      {texto}
    </button>
  )
}

export function EjercicioOrdenarPalabras({
  payload,
  bloqueado,
  reinicio,
  onCambio,
}: PropsEjercicioOrdenarPalabras) {
  const [seleccion, setSeleccion] = useState<number[]>([])
  const onCambioRef = useRef(onCambio)
  onCambioRef.current = onCambio

  const indicesBanco = useMemo(() => {
    const indices = payload.palabras.map((_, indice) => indice)

    return [...indices].sort((a, b) => {
      const claveA = `${a}-${payload.palabras[a] ?? ''}`
      const claveB = `${b}-${payload.palabras[b] ?? ''}`

      return claveOrden(claveA) - claveOrden(claveB)
    })
  }, [payload.palabras])

  useEffect(() => {
    setSeleccion([])
  }, [reinicio])

  const agregar = useCallback((indice: number) => {
    setSeleccion((actual) => (actual.includes(indice) ? actual : [...actual, indice]))
  }, [])

  const quitar = useCallback((indice: number) => {
    setSeleccion((actual) => actual.filter((item) => item !== indice))
  }, [])

  const alSoltarEnRespuesta = useCallback(
    (datos: DatosArrastre) => {
      if (datos.tipo !== 'banco') {
        return
      }

      const indice = Number(datos.id)

      if (Number.isInteger(indice)) {
        agregar(indice)
      }
    },
    [agregar],
  )

  const alSoltarEnBanco = useCallback(
    (datos: DatosArrastre) => {
      if (datos.tipo !== 'respuesta') {
        return
      }

      const indice = Number(datos.id)

      if (Number.isInteger(indice)) {
        quitar(indice)
      }
    },
    [quitar],
  )

  const zonaRespuesta = useZonaSoltar<HTMLDivElement>(alSoltarEnRespuesta)
  const zonaBanco = useZonaSoltar<HTMLDivElement>(alSoltarEnBanco)

  useEffect(() => {
    onCambioRef.current({
      tipo: 'orden',
      palabras: seleccion.map((indice) => payload.palabras[indice] ?? ''),
    })
  }, [seleccion, payload.palabras])

  const propsPalabra = { bloqueado, onQuitar: quitar, onAgregar: agregar }

  return (
    <div className="mx-auto flex w-full max-w-lg animate-entrada flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Ordena las palabras para decir</p>
          <p className="font-display text-xl leading-tight font-semibold tracking-tight">
            {payload.traduccion}
          </p>
        </div>
        <BotonAudio texto={payload.oracionCorrecta} etiqueta="Reproducir la oración" />
      </div>
      <div
        ref={zonaRespuesta.ref}
        aria-label="Tu respuesta"
        className={cn(
          'flex min-h-20 flex-wrap items-center gap-2.5 rounded-3xl border border-dashed border-border/70 bg-card/60 p-3.5 transition-colors duration-200',
          zonaRespuesta.sobreZona && 'border-primary bg-primary/10',
        )}
      >
        {seleccion.length === 0 ? (
          <span className="text-sm text-muted-foreground">Toca o arrastra palabras aquí</span>
        ) : (
          seleccion.map((indice) => (
            <Palabra
              key={`respuesta-${indice}`}
              texto={payload.palabras[indice] ?? ''}
              indice={indice}
              enRespuesta
              {...propsPalabra}
            />
          ))
        )}
      </div>
      <div
        ref={zonaBanco.ref}
        aria-label="Palabras disponibles"
        className={cn(
          'flex min-h-20 flex-wrap items-center gap-2.5 rounded-3xl border border-border/60 bg-muted/40 p-3.5 transition-colors duration-200',
          zonaBanco.sobreZona && 'border-primary bg-primary/10',
        )}
      >
        {indicesBanco.map((indice) =>
          seleccion.includes(indice) ? null : (
            <Palabra
              key={`banco-${indice}`}
              texto={payload.palabras[indice] ?? ''}
              indice={indice}
              enRespuesta={false}
              {...propsPalabra}
            />
          ),
        )}
      </div>
    </div>
  )
}
