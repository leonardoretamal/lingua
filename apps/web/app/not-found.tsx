import { Button } from '@lingua/ui/components/button'
import { Logo } from '@lingua/ui/components/logo'
import { CompassIcon } from 'lucide-react'
import Link from 'next/link'

export default function NoEncontrada() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold tracking-wide text-primary uppercase">
          Error 404
        </span>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Esta página no existe</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Puede que el enlace esté mal escrito o que la página se haya movido. Vuelve al panel para
          seguir con tu estudio.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button className="rounded-full" nativeButton={false} render={<Link href="/panel" />}>
          <CompassIcon aria-hidden="true" />
          Ir al panel
        </Button>
        <Button
          variant="outline"
          className="rounded-full"
          nativeButton={false}
          render={<Link href="/" />}
        >
          Volver al inicio
        </Button>
      </div>
    </div>
  )
}
