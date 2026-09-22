'use client'

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'

import { EstadoError } from '@lingua/ui/components/estado-error'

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
    <div className="flex min-h-dvh items-center justify-center px-6">
      <EstadoError onReintentar={reset} />
    </div>
  )
}
