'use client'

import { Button } from '@lingua/ui/components/button'
import { EstadoError } from '@lingua/ui/components/estado-error'
import Link from 'next/link'

interface PropsErrorChat {
  reset: () => void
}

export default function ErrorChat({ reset }: PropsErrorChat) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <EstadoError
        titulo="No se pudo cargar el chat"
        descripcion="Ocurrió un problema al cargar tus conversaciones. Intenta de nuevo."
        onReintentar={reset}
      />
      <Button
        variant="outline"
        className="min-h-11 self-center rounded-xl"
        nativeButton={false}
        render={<Link href="/chat" />}
      >
        Volver al chat
      </Button>
    </div>
  )
}
