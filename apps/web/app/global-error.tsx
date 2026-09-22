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
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0 }}>
        <div
          style={{
            alignItems: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            justifyContent: 'center',
            minHeight: '100dvh',
            padding: '1.5rem',
            textAlign: 'center',
          }}
        >
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Algo salió mal</h1>
          <p style={{ color: '#475569', maxWidth: '24rem' }}>
            Ocurrió un error inesperado. Intenta de nuevo.
          </p>
          <button
            onClick={reset}
            style={{
              border: '1px solid #D1E7DD',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              padding: '0.5rem 1rem',
            }}
            type="button"
          >
            Reintentar
          </button>
        </div>
      </body>
    </html>
  )
}
