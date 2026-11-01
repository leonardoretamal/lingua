'use client'

import { useEffect, useState } from 'react'

export function useDebounce<T>(valor: T, retraso = 350): T {
  const [diferido, setDiferido] = useState(valor)

  useEffect(() => {
    const temporizador = setTimeout(() => setDiferido(valor), retraso)

    return () => clearTimeout(temporizador)
  }, [valor, retraso])

  return diferido
}
