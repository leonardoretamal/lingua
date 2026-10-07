'use client'

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'

interface PropsErrorGlobal {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ErrorGlobal({ error, reset }: PropsErrorGlobal) {
  useEffect(() => {
    Sentry.captureException(error)
    console.error(JSON.stringify({ evento: 'error_global', digest: error.digest ?? null }))
  }, [error])

  return (
    <html lang="es">
      <body style={{ margin: 0 }}>
        <div
          className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-10 text-center text-foreground"
          style={{
            alignItems: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            justifyContent: 'center',
            minHeight: '100dvh',
            padding: '1.5rem',
            textAlign: 'center',
          }}
        >
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Algo salió mal</h1>
            <p className="max-w-sm text-sm text-balance text-muted-foreground">
              Ocurrió un error inesperado. Intenta de nuevo.
            </p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-6 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            style={{ border: 'none', cursor: 'pointer' }}
          >
            Reintentar
          </button>
        </div>
      </body>
    </html>
  )
}
