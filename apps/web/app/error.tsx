'use client'

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'

import { Card } from '@lingua/ui/components/card'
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
    <div className="flex min-h-dvh items-center justify-center px-6 py-10">
      <div className="w-full max-w-md">
        <Card className="rounded-xl border-border shadow-sm ring-0">
          <EstadoError onReintentar={reset} className="py-10" />
        </Card>
      </div>
    </div>
  )
}
