import Link from 'next/link'

import { Button } from '@lingua/ui/components/button'
import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
import { Revelar } from '@lingua/ui/components/revelar'
import { BookOpenIcon, HeadphonesIcon, RotateCcwIcon, SparklesIcon, TrophyIcon } from 'lucide-react'

import { Encabezado } from '@/components/encabezado'
import { obtenerSesion } from '@/lib/sesion'

const FRASES = [
  { hangul: '안녕하세요', romanizacion: 'annyeonghaseyo', traduccion: 'Hola' },
  { hangul: '감사합니다', romanizacion: 'gamsahamnida', traduccion: 'Gracias' },
  { hangul: '화이팅', romanizacion: 'hwaiting', traduccion: 'Ánimo' },
]

const CARACTERISTICAS = [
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

export default async function PaginaInicio() {
  const sesion = await obtenerSesion()

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-hidden">
      <Encabezado />

      <main className="flex flex-1 flex-col">
        <section className="relative px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute inset-0 bg-linear-to-b from-primary/10 via-background to-transparent" />
            <PatronCoreano className="absolute inset-0 opacity-[0.07] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />
            <div className="animate-flotar absolute -top-24 -right-16 size-72 rounded-full bg-accent/20 blur-3xl" />
            <div className="absolute top-40 -left-24 size-72 rounded-full bg-primary/10 blur-3xl" />
          </div>

          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <Revelar className="flex flex-col items-start gap-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
                <SparklesIcon className="size-3.5 text-primary" aria-hidden="true" />
                Coreano de A0 a C2, para hispanohablantes
              </span>
              <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Aprende coreano <span className="text-primary">desde cero</span>, hasta nivel
                avanzado
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
                Frases útiles para el día a día, gramática explicada a fondo y repasos que se
                adaptan a tu ritmo.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  size="lg"
                  className="h-11 rounded-xl px-6 text-base"
                  nativeButton={false}
                  render={<Link href={sesion ? '/panel' : '/registro'} />}
                >
                  {sesion ? 'Ir a la app' : 'Empieza ahora'}
                </Button>
                {sesion ? null : (
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-11 rounded-xl px-6 text-base"
                    nativeButton={false}
                    render={<Link href="/iniciar-sesion" />}
                  >
                    Ya tengo cuenta
                  </Button>
                )}
              </div>
            </Revelar>

            <Revelar retraso={0.12} className="grid grid-cols-2 gap-4 sm:gap-5">
              {FRASES.map((frase, indice) => (
                <div
                  key={frase.hangul}
                  className="animate-flotar rounded-3xl border border-border/70 bg-card/90 p-5 shadow-flotante backdrop-blur-sm odd:sm:mt-8"
                  style={{ animationDelay: `${indice * 0.7}s` }}
                >
                  <p className="font-sans text-2xl leading-tight font-semibold break-keep sm:text-3xl">
                    {frase.hangul}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{frase.romanizacion}</p>
                  <p className="mt-3 text-sm font-medium">{frase.traduccion}</p>
                </div>
              ))}
              <div className="hidden rounded-3xl border border-dashed border-primary/30 bg-primary/5 p-5 sm:block">
                <p className="text-2xl font-semibold break-keep sm:text-3xl">한국어</p>
                <p className="mt-1 text-xs text-muted-foreground">hangugeo</p>
                <p className="mt-3 text-sm font-medium">Idioma coreano</p>
              </div>
            </Revelar>
          </div>
        </section>

        <section className="relative border-y border-border/60 px-4 py-16 sm:px-6 sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-accent/10 via-background to-primary/5"
          />
          <div className="mx-auto w-full max-w-6xl">
            <Revelar className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                Todo lo que necesitas para avanzar sin frustrarte
              </h2>
              <p className="mt-3 text-pretty text-muted-foreground">
                Una app pensada para quien empieza sin saber nada, con el coreano y el español
                siempre claros.
              </p>
            </Revelar>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {CARACTERISTICAS.map((caracteristica, indice) => (
                <Revelar key={caracteristica.titulo} retraso={indice * 0.06}>
                  <div className="group h-full rounded-2xl border border-border/70 bg-card/90 p-6 shadow-flotante backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-elevada">
                    <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-105">
                      <caracteristica.icono className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold">{caracteristica.titulo}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {caracteristica.descripcion}
                    </p>
                  </div>
                </Revelar>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-16 sm:px-6 sm:py-24">
          <Revelar className="mx-auto w-full max-w-3xl">
            <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-linear-to-br from-primary/15 via-card to-accent/15 px-6 py-12 text-center shadow-elevada sm:px-12">
              <PatronCoreano className="pointer-events-none absolute inset-0 opacity-[0.06]" />
              <div className="relative flex flex-col items-center gap-4">
                <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                  Tu primer paso en coreano empieza hoy
                </h2>
                <p className="max-w-xl text-pretty text-muted-foreground">
                  Desde el alfabeto hasta conversaciones reales, a tu ritmo y en tu idioma.
                </p>
                <Button
                  size="lg"
                  className="mt-2 h-11 rounded-xl px-6 text-base"
                  nativeButton={false}
                  render={<Link href={sesion ? '/panel' : '/registro'} />}
                >
                  {sesion ? 'Continuar aprendiendo' : 'Crear mi cuenta gratis'}
                </Button>
              </div>
            </div>
          </Revelar>
        </section>
      </main>

      <footer className="border-t border-border/60 px-4 py-6 text-center text-xs text-muted-foreground sm:px-6">
        Lingua
      </footer>
    </div>
  )
}
