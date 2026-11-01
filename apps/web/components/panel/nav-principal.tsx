'use client'

import {
  BarChart3Icon,
  BookOpenIcon,
  HeadphonesIcon,
  LayoutDashboardIcon,
  LanguagesIcon,
  NotebookPenIcon,
  PhoneIcon,
  RotateCcwIcon,
  SettingsIcon,
  TrophyIcon,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { Badge } from '@lingua/ui/components/badge'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { cn } from '@lingua/ui/lib/utils'

interface EnlaceNav {
  href: string
  etiqueta: string
  icono: LucideIcon
  disponible: boolean
  visible?: boolean
}

const ENLACES: EnlaceNav[] = [
  { href: '/panel', etiqueta: 'Panel', icono: LayoutDashboardIcon, disponible: true },
  { href: '/alfabeto', etiqueta: 'Alfabeto', icono: LanguagesIcon, disponible: true },
  { href: '/repasos', etiqueta: 'Repasos', icono: RotateCcwIcon, disponible: true },
  { href: '/audio', etiqueta: 'Audio', icono: HeadphonesIcon, disponible: true },
  { href: '/llamada', etiqueta: 'Llamada', icono: PhoneIcon, disponible: true },
  { href: '/gramatica', etiqueta: 'Gramática', icono: BookOpenIcon, disponible: true },
  { href: '/reto', etiqueta: 'Reto', icono: TrophyIcon, disponible: true },
  { href: '/estadisticas', etiqueta: 'Estadísticas', icono: BarChart3Icon, disponible: true },
  { href: '/diario', etiqueta: 'Diario', icono: NotebookPenIcon, disponible: true, visible: false },
  { href: '/ajustes', etiqueta: 'Ajustes', icono: SettingsIcon, disponible: true },
]

export function NavPrincipal() {
  const ruta = usePathname()
  const enlacesVisibles = ENLACES.filter((enlace) => enlace.visible !== false)

  return (
    <>
      <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 py-6 pl-3 md:block">
        <TarjetaSuperficie className="flex h-full flex-col p-3">
          <nav
            aria-label="Navegación principal"
            className="flex flex-1 flex-col gap-1 overflow-y-auto"
          >
            {enlacesVisibles.map((enlace) => {
              const activo = ruta.startsWith(enlace.href)

              if (!enlace.disponible) {
                return (
                  <span
                    key={enlace.href}
                    aria-disabled="true"
                    className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-muted-foreground"
                  >
                    <enlace.icono className="size-4" aria-hidden="true" />
                    {enlace.etiqueta}
                    <Badge variant="outline" className="ml-auto">
                      Pronto
                    </Badge>
                  </span>
                )
              }

              return (
                <Link
                  key={enlace.href}
                  href={enlace.href}
                  aria-current={activo ? 'page' : undefined}
                  className={cn(
                    'group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                    activo
                      ? 'bg-primary text-primary-foreground shadow-flotante'
                      : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'grid size-7 shrink-0 place-items-center rounded-xl transition-colors',
                      activo
                        ? 'bg-primary-foreground/15'
                        : 'bg-secondary/70 group-hover:bg-background',
                    )}
                  >
                    <enlace.icono className="size-4" />
                  </span>
                  {enlace.etiqueta}
                </Link>
              )
            })}
          </nav>
        </TarjetaSuperficie>
      </aside>

      <nav
        aria-label="Navegación principal móvil"
        className="fixed inset-x-3 bottom-3 z-50 md:hidden"
      >
        <div className="flex items-center gap-0.5 overflow-x-auto rounded-full border border-border bg-card px-1.5 py-1.5 shadow-elevada [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {enlacesVisibles.map((enlace) => {
            const activo = ruta.startsWith(enlace.href)

            if (!enlace.disponible) {
              return (
                <span
                  key={enlace.href}
                  aria-disabled="true"
                  className="flex min-w-14 shrink-0 grow basis-16 flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-[0.65rem] font-medium text-muted-foreground"
                >
                  <enlace.icono className="size-5" aria-hidden="true" />
                  {enlace.etiqueta}
                </span>
              )
            }

            return (
              <Link
                key={enlace.href}
                href={enlace.href}
                aria-current={activo ? 'page' : undefined}
                className={cn(
                  'flex min-w-14 shrink-0 grow basis-16 flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-[0.65rem] font-medium transition-colors',
                  activo ? 'bg-primary/12 text-primary' : 'text-muted-foreground',
                )}
              >
                <enlace.icono className="size-5" aria-hidden="true" />
                {enlace.etiqueta}
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}
