'use client'

import { Button } from '@lingua/ui/components/button'
import Link from 'next/link'

export function BotonReintentar() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-2 sm:flex-row sm:justify-center">
      <Button
        type="button"
        size="lg"
        className="rounded-full"
        onClick={() => window.location.reload()}
      >
        Reintentar
      </Button>
      <Button
        variant="outline"
        size="lg"
        className="rounded-full"
        nativeButton={false}
        render={<Link href="/panel" />}
      >
        Ir al panel
      </Button>
    </div>
  )
}
