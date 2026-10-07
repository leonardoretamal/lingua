'use client'

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'

import { Card } from '@lingua/ui/components/card'
import { EstadoError } from '@lingua/ui/components/estado-error'
import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { Grano } from '@lingua/ui/components/grano'
import { Mascota } from '@lingua/ui/components/mascota'

interface PropsError {
  error: Error & { digest?: string }
  reset: () => void
}

export default function Error({ error, reset }: PropsError) {
  useEffect(() => {
    Sentry.captureException(error)
    console.error(JSON.stringify({ evento: 'error_de_pagina', digest: error.digest ?? null }))
  }, [error])

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-6 py-10">
      <FondoMesh />
      <Grano className="opacity-[0.04]" />

      <div className="relative w-full max-w-md">
        <Mascota
          tamano={76}
          expresion="animo"
          titulo="Mascota de Lingua"
          className="absolute -top-9 -right-2 z-10 rotate-6"
        />
        <Card variant="glass" className="rounded-4xl shadow-glass">
          <EstadoError onReintentar={reset} className="py-10" />
        </Card>
      </div>
    </div>
  )
}
