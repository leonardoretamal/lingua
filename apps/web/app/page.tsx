import Link from 'next/link'
import type { Metadata } from 'next'

import { Button } from '@lingua/ui/components/button'
import {
  ArrowRightIcon,
  BookOpenIcon,
  CheckIcon,
  HeadphonesIcon,
  RotateCcwIcon,
  TrophyIcon,
  type LucideIcon,
} from 'lucide-react'

import { Encabezado } from '@/components/encabezado'
import { obtenerSesion } from '@/lib/sesion'

const CARACTERISTICAS: { icono: LucideIcon; titulo: string; descripcion: string }[] = [
  {
    icono: BookOpenIcon,
    titulo: 'Gramática a fondo',
    descripcion:
      'Cada regla con fórmula, ejemplos y comparación con el español, el inglés y el chino.',
  },
  {
    icono: RotateCcwIcon,
    titulo: 'Repaso inteligente',
    descripcion: 'Tarjetas que vuelven justo antes de que las olvides, con explicación del error.',
  },
  {
    icono: HeadphonesIcon,
    titulo: 'Modo solo escuchar',
    descripcion: 'Reproduce las frases de una lección en bucle, ideal para practicar sin mirar.',
  },
  {
    icono: TrophyIcon,
    titulo: 'Retos y progreso',
    descripcion: 'Racha, XP y un reto semanal de gramática para no perder el ritmo.',
  },
]

const DATOS = [
  { valor: 'A0-C2', etiqueta: 'Siete niveles' },
  { valor: '173', etiqueta: 'Reglas de gramática' },
  { valor: '14', etiqueta: 'Tipos de ejercicio' },
  { valor: '24', etiqueta: 'Lecciones por nivel' },
]

const BENEFICIOS = ['Sin anuncios', 'Audio en cada frase', 'Repaso adaptativo']

export default async function PaginaInicio() {
  const sesion = await obtenerSesion()
  const destino = sesion ? '/panel' : '/registro'

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Encabezado />

      <main className="flex flex-1 flex-col">
        <section className="border-b border-border">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2">
            <div className="flex flex-col items-start gap-6">
              <h1 className="text-4xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl">
                Aprende coreano desde cero hasta nivel avanzado
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
                Frases del día a día, gramática explicada a fondo y repasos que se adaptan a tu
                ritmo. De A0 a C2, para hispanohablantes.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  size="lg"
                  className="h-11 rounded-lg px-6 text-base"
                  nativeButton={false}
                  render={<Link href={destino} />}
                >
                  {sesion ? 'Ir a la app' : 'Empieza ahora'}
                  <ArrowRightIcon className="size-4" aria-hidden="true" />
                </Button>
                {sesion ? null : (
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-11 rounded-lg px-6 text-base"
                    nativeButton={false}
                    render={<Link href="/iniciar-sesion" />}
                  >
                    Ya tengo cuenta
                  </Button>
                )}
              </div>
              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {BENEFICIOS.map((beneficio) => (
                  <li key={beneficio} className="flex items-center gap-2">
                    <CheckIcon className="size-4 text-primary" aria-hidden="true" />
                    {beneficio}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-3 border-b border-border px-5 py-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
                  <BookOpenIcon className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">Unidad 1, Supervivencia</p>
                  <p className="text-xs text-muted-foreground">Lección 2 de 5</p>
                </div>
              </div>
              <div className="flex flex-col gap-4 p-5">
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>Progreso de la unidad</span>
                    <span>42%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full w-[42%] rounded-full bg-primary" />
                  </div>
                </div>
                <div className="rounded-xl border border-border p-4">
                  <p className="text-2xl font-semibold">안녕하세요</p>
                  <p className="mt-1 text-sm text-muted-foreground">annyeonghaseyo, Hola</p>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl border border-border p-3">
                    <p className="text-lg font-semibold">12</p>
                    <p className="text-xs text-muted-foreground">Racha</p>
                  </div>
                  <div className="rounded-xl border border-border p-3">
                    <p className="text-lg font-semibold">340</p>
                    <p className="text-xs text-muted-foreground">XP</p>
                  </div>
                  <div className="rounded-xl border border-border p-3">
                    <p className="text-lg font-semibold">3</p>
                    <p className="text-xs text-muted-foreground">Logros</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-border">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-4">
            {DATOS.map((dato) => (
              <div key={dato.etiqueta} className="flex flex-col gap-1">
                <span className="text-3xl font-bold tracking-tight text-primary">{dato.valor}</span>
                <span className="text-sm text-muted-foreground">{dato.etiqueta}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="border-b border-border">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
              Todo lo que necesitas para avanzar
            </h2>
            <p className="mt-3 max-w-2xl text-pretty text-muted-foreground">
              Una app pensada para quien empieza sin saber nada, con el coreano y el español siempre
              claros.
            </p>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {CARACTERISTICAS.map((caracteristica) => (
                <div
                  key={caracteristica.titulo}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5"
                >
                  <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
                    <caracteristica.icono className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-semibold">{caracteristica.titulo}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {caracteristica.descripcion}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section>
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="flex flex-col items-start gap-5 rounded-2xl border border-border bg-card p-8 sm:items-center sm:p-12 sm:text-center">
              <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                Tu primer paso en coreano empieza hoy
              </h2>
              <p className="max-w-xl text-pretty text-muted-foreground">
                Desde el alfabeto hasta conversaciones reales, a tu ritmo y en tu idioma.
              </p>
              <Button
                size="lg"
                className="h-11 rounded-lg px-6 text-base"
                nativeButton={false}
                render={<Link href={destino} />}
              >
                {sesion ? 'Continuar aprendiendo' : 'Crear mi cuenta gratis'}
                <ArrowRightIcon className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border px-4 py-8 sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 text-sm text-muted-foreground sm:flex-row">
          <span className="font-semibold text-foreground">Lingua</span>
          <span>Hecho para hispanohablantes que empiezan de cero.</span>
        </div>
      </footer>
    </div>
  )
}
