import Link from 'next/link'

import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { GlassCard } from '@lingua/ui/components/glass-card'
import { Grano } from '@lingua/ui/components/grano'
import { Logo } from '@lingua/ui/components/logo'
import { Mascota } from '@lingua/ui/components/mascota'
import { ProgressRing } from '@lingua/ui/components/progress-ring'
import { Revelar } from '@lingua/ui/components/revelar'
import { SectionHeading } from '@lingua/ui/components/section-heading'
import { StatCard } from '@lingua/ui/components/stat-card'
import { Chispa, Confeti, Corazon, Destello, Estrella } from '@lingua/ui/components/stickers'
import {
  ArrowRightIcon,
  BookOpenIcon,
  HeadphonesIcon,
  LayersIcon,
  RotateCcwIcon,
  TrophyIcon,
} from 'lucide-react'

import { Encabezado } from '@/components/encabezado'
import { obtenerSesion } from '@/lib/sesion'

const CARACTERISTICAS = [
  {
    icono: BookOpenIcon,
    titulo: 'Gramática a fondo',
    descripcion:
      'Cada regla con fórmula, ejemplos y comparación con el español, el inglés y el chino.',
    tono: 'bg-primary/12 text-primary',
  },
  {
    icono: RotateCcwIcon,
    titulo: 'Repaso inteligente',
    descripcion: 'Tarjetas que vuelven justo antes de que las olvides, con explicación del error.',
    tono: 'bg-periwinkle/15 text-periwinkle',
  },
  {
    icono: HeadphonesIcon,
    titulo: 'Modo solo escuchar',
    descripcion: 'Reproduce las frases de una lección en bucle, ideal para practicar sin mirar.',
    tono: 'bg-gold/20 text-gold-foreground dark:text-gold',
  },
  {
    icono: TrophyIcon,
    titulo: 'Retos y progreso',
    descripcion: 'Racha, XP y un reto semanal de gramática para no perder el ritmo.',
    tono: 'bg-success/15 text-success',
  },
]

export default async function PaginaInicio() {
  const sesion = await obtenerSesion()

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-hidden">
      <FondoMesh />
      <Grano className="opacity-[0.03]" />
      <Encabezado />

      <main className="flex flex-1 flex-col">
        <section className="relative px-4 pt-10 pb-16 sm:px-6 sm:pt-16 sm:pb-24">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.02fr_0.98fr]">
            <Revelar className="flex flex-col items-start gap-6">
              <Badge
                variant="gold"
                className="h-auto gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium"
              >
                <Destello className="size-3.5" />
                Coreano de A0 a C2 para hispanohablantes
              </Badge>
              <h1 className="font-display text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Aprende coreano <span className="text-primary italic">desde cero</span>, hasta nivel
                avanzado
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
                Frases útiles para el día a día, gramática explicada a fondo y repasos que se
                adaptan a tu ritmo.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  size="lg"
                  className="h-12 rounded-full px-7 text-base shadow-glow"
                  nativeButton={false}
                  render={<Link href={sesion ? '/panel' : '/registro'} />}
                >
                  {sesion ? 'Ir a la app' : 'Empieza ahora'}
                  <ArrowRightIcon className="size-4" aria-hidden="true" />
                </Button>
                {sesion ? null : (
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-12 rounded-full px-7 text-base"
                    nativeButton={false}
                    render={<Link href="/iniciar-sesion" />}
                  >
                    Ya tengo cuenta
                  </Button>
                )}
              </div>
              <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Estrella className="size-4 text-gold" />
                  Siete niveles completos
                </li>
                <li className="flex items-center gap-2">
                  <Corazon className="size-4 text-primary" />
                  Voz del navegador en cada frase
                </li>
                <li className="flex items-center gap-2">
                  <Chispa className="size-4 text-periwinkle" />
                  Repaso que se adapta a ti
                </li>
              </ul>
            </Revelar>

            <Revelar retraso={0.12} className="relative mx-auto w-full max-w-md">
              <Estrella className="animate-flotar absolute -top-6 -right-3 size-8 text-gold" />
              <Destello className="animate-flotar absolute top-1/3 -left-4 size-7 text-periwinkle" />

              <GlassCard className="rounded-4xl p-7 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                      Lección en curso
                    </span>
                    <p className="mt-2 font-display text-xl leading-tight font-semibold">
                      El alfabeto coreano
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">A0, Introducción</p>
                  </div>
                  <Mascota tamano={76} expresion="feliz" titulo="Mascota de Lingua" />
                </div>

                <div className="mt-6 flex items-center gap-4 rounded-3xl border border-border/60 bg-background/70 p-4 shadow-flotante">
                  <ProgressRing valor={42} tamano={64} grosor={8} etiqueta="Nivel A0" />
                  <div className="min-w-0">
                    <p className="font-sans text-xl leading-tight font-semibold">안녕하세요</p>
                    <p className="text-xs text-muted-foreground">annyeonghaseyo, Hola</p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-border/60 bg-background/70 p-3 text-center shadow-flotante">
                    <Estrella className="mx-auto block size-4 text-gold" />
                    <p className="mt-1 font-display text-lg leading-none font-semibold">12</p>
                    <p className="mt-1 text-[0.7rem] text-muted-foreground">Días de racha</p>
                  </div>
                  <div className="rounded-2xl border border-border/60 bg-background/70 p-3 text-center shadow-flotante">
                    <Confeti className="mx-auto block size-4 text-periwinkle" />
                    <p className="mt-1 font-display text-lg leading-none font-semibold">340</p>
                    <p className="mt-1 text-[0.7rem] text-muted-foreground">XP ganados</p>
                  </div>
                  <div className="rounded-2xl border border-border/60 bg-background/70 p-3 text-center shadow-flotante">
                    <Corazon className="mx-auto block size-4 text-primary" />
                    <p className="mt-1 font-display text-lg leading-none font-semibold">3</p>
                    <p className="mt-1 text-[0.7rem] text-muted-foreground">Logros</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-2xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
                  <Chispa className="size-4 shrink-0" />
                  Ya sabes saludar y dar las gracias
                </div>
              </GlassCard>
            </Revelar>
          </div>
        </section>

        <section className="px-4 pt-8 pb-6 sm:px-6 sm:pt-12 sm:pb-10">
          <div className="mx-auto grid w-full max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icono={<LayersIcon />}
              valor="A0 a C2"
              etiqueta="Siete niveles completos"
              tono="periwinkle"
            />
            <StatCard
              icono={<BookOpenIcon />}
              valor="173"
              etiqueta="Reglas de gramática"
              tono="primary"
            />
            <StatCard
              icono={<HeadphonesIcon />}
              valor="14"
              etiqueta="Tipos de ejercicio"
              tono="gold"
            />
            <StatCard
              icono={<TrophyIcon />}
              valor="Semanal"
              etiqueta="Reto de gramática"
              tono="success"
            />
          </div>
        </section>

        <section className="relative border-y border-border/60 px-4 py-16 sm:px-6 sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-accent/10 via-background to-primary/5"
          />
          <div className="mx-auto w-full max-w-6xl">
            <Revelar>
              <SectionHeading
                kicker="Por qué Lingua"
                titulo="Todo lo que necesitas para avanzar sin frustrarte"
                descripcion="Una app pensada para quien empieza sin saber nada, con el coreano y el español siempre claros."
                className="mx-auto max-w-2xl justify-center text-center"
              />
            </Revelar>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {CARACTERISTICAS.map((caracteristica, indice) => (
                <Revelar key={caracteristica.titulo} retraso={indice * 0.06} className="h-full">
                  <GlassCard className="group h-full rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-elevada">
                    <span
                      className={`grid size-11 place-items-center rounded-2xl ${caracteristica.tono} transition-transform duration-300 group-hover:scale-105`}
                    >
                      <caracteristica.icono className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 font-display text-base font-semibold">
                      {caracteristica.titulo}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {caracteristica.descripcion}
                    </p>
                  </GlassCard>
                </Revelar>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-16 sm:px-6 sm:py-24">
          <Revelar className="mx-auto w-full max-w-4xl">
            <div className="relative isolate overflow-hidden rounded-4xl border border-glass-border bg-linear-to-br from-primary/15 via-card to-periwinkle/15 px-6 py-12 text-center shadow-elevada sm:px-12">
              <FondoMesh className="opacity-70" />
              <div className="relative flex flex-col items-center gap-5">
                <Mascota
                  tamano={96}
                  expresion="animo"
                  titulo="Mascota de Lingua"
                  className="animate-flotar"
                />
                <h2 className="font-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                  Tu primer paso en coreano empieza hoy
                </h2>
                <p className="max-w-xl text-pretty text-muted-foreground">
                  Desde el alfabeto hasta conversaciones reales, a tu ritmo y en tu idioma.
                </p>
                <Button
                  size="lg"
                  className="mt-2 h-12 rounded-full px-7 text-base shadow-glow"
                  nativeButton={false}
                  render={<Link href={sesion ? '/panel' : '/registro'} />}
                >
                  {sesion ? 'Continuar aprendiendo' : 'Crear mi cuenta gratis'}
                  <ArrowRightIcon className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </Revelar>
        </section>
      </main>

      <footer className="border-t border-border/60 px-4 py-8 sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
          <Logo />
          <p className="text-xs text-muted-foreground">
            Hecho para hispanohablantes que empiezan de cero.
          </p>
        </div>
      </footer>
    </div>
  )
}
