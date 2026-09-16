import { Logo } from '@lingua/ui/components/logo'

import { BotonTema } from '@/components/boton-tema'

export default function PaginaInicio() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 py-4 sm:px-6">
        <Logo />
        <BotonTema />
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-5 px-6 pb-24 text-center">
        <span className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
          Coreano A1 en preparación
        </span>
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Aprende coreano desde cero
        </h1>
        <p className="max-w-md text-balance text-muted-foreground">
          Frases útiles para el día a día y gramática explicada a fondo, pensadas para
          hispanohablantes.
        </p>
      </main>
      <footer className="px-4 py-6 text-center text-xs text-muted-foreground sm:px-6">
        Lingua
      </footer>
    </div>
  )
}
