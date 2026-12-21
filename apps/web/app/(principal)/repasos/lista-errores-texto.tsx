'use client'

import { Button } from '@lingua/ui/components/button'
import { CheckIcon } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useRef, useState } from 'react'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import type { ErrorTextoPendiente } from '@/lib/errores-texto'

import { resolverErrorTexto } from './acciones'

interface PropsListaErroresTexto {
  errores: ErrorTextoPendiente[]
}

export function ListaErroresTexto({ errores: iniciales }: PropsListaErroresTexto) {
  const [errores, setErrores] = useState(iniciales)
  const [aviso, setAviso] = useState<string | null>(null)
  const objetivoRef = useRef<ErrorTextoPendiente | null>(null)
  const listaRef = useRef<HTMLUListElement>(null)

  const { ejecutar, cargando, error } = useAccionAsincrona(
    useCallback(async () => {
      const fila = objetivoRef.current

      if (!fila) {
        return
      }

      await resolverErrorTexto(fila.id)
      setErrores((actuales) => actuales.filter((actual) => actual.id !== fila.id))
      setAviso(`${fila.texto} pasa a tus errores resueltos.`)
      objetivoRef.current = null
      listaRef.current?.focus()
    }, []),
  )

  return (
    <div className="flex flex-col gap-3">
      {error ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
          <span>No se pudo marcar el error como resuelto. Intenta de nuevo.</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 rounded-full"
            onClick={() => void ejecutar()}
          >
            Reintentar
          </Button>
        </div>
      ) : null}
      {aviso ? (
        <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
          {aviso}
        </p>
      ) : null}
      {errores.length === 0 ? (
        <p role="status" className="text-sm text-muted-foreground">
          No te quedan errores del reto por repasar.
        </p>
      ) : (
        <ul ref={listaRef} tabIndex={-1} className="flex flex-col gap-3 outline-none">
          {errores.map((fila) => (
            <li
              key={fila.id}
              className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3"
            >
              <p className="font-medium break-words [overflow-wrap:anywhere]">{fila.texto}</p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {fila.reglaSlug ? (
                  <Link
                    href={`/gramatica?q=${encodeURIComponent(fila.reglaNombre ?? fila.reglaSlug)}`}
                    className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    {fila.reglaNombre ?? 'Ver la regla'}
                  </Link>
                ) : (
                  <span className="text-sm text-muted-foreground">Sin regla asociada</span>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {fila.veces > 1 ? (
                    <span className="text-xs text-muted-foreground">
                      Fallada {fila.veces} veces
                    </span>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-11 rounded-full"
                    disabled={cargando}
                    onClick={() => {
                      objetivoRef.current = fila
                      setAviso(null)
                      void ejecutar()
                    }}
                  >
                    <CheckIcon aria-hidden="true" />
                    Marcar resuelto
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
