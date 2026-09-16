'use client'

import { useEffect } from 'react'

import { Button } from '@lingua/ui/components/button'

interface PropsError {
  error: Error & { digest?: string }
  reset: () => void
}

export default function Error({ error, reset }: PropsError) {
  useEffect(() => {
    console.error(JSON.stringify({ evento: 'error_de_pagina', digest: error.digest ?? null }))
  }, [error])

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-xl font-semibold">Algo salió mal</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Ocurrió un error inesperado. Intenta de nuevo.
      </p>
      <Button onClick={reset}>Reintentar</Button>
    </div>
  )
}
