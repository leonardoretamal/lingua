'use client'

import { useCallback, useState } from 'react'

export function useAccionAsincrona<Resultado>(accion: () => Promise<Resultado>) {
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const ejecutar = useCallback(async () => {
    setCargando(true)
    setError(null)

    try {
      return await accion()
    } catch (excepcion) {
      const errorNormalizado =
        excepcion instanceof Error ? excepcion : new Error('Ocurrió un error inesperado')
      setError(errorNormalizado)
      return undefined
    } finally {
      setCargando(false)
    }
  }, [accion])

  return { ejecutar, cargando, error }
}
