'use client'

import {
  BarChart3Icon,
  BookOpenIcon,
  HeadphonesIcon,
  LayoutDashboardIcon,
  LanguagesIcon,
  NotebookPenIcon,
  RotateCcwIcon,
  SettingsIcon,
  TrophyIcon,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { Badge } from '@lingua/ui/components/badge'
import { cn } from '@lingua/ui/lib/utils'

interface EnlaceNav {
  href: string
  etiqueta: string
  icono: LucideIcon
  disponible: boolean
}

const ENLACES: EnlaceNav[] = [
  { href: '/panel', etiqueta: 'Panel', icono: LayoutDashboardIcon, disponible: true },
  { href: '/alfabeto', etiqueta: 'Alfabeto', icono: LanguagesIcon, disponible: true },
  { href: '/repasos', etiqueta: 'Repasos', icono: RotateCcwIcon, disponible: true },
  { href: '/audio', etiqueta: 'Audio', icono: HeadphonesIcon, disponible: true },
  { href: '/gramatica', etiqueta: 'Gramática', icono: BookOpenIcon, disponible: true },
  { href: '/reto', etiqueta: 'Reto', icono: TrophyIcon, disponible: true },
  { href: '/estadisticas', etiqueta: 'Estadísticas', icono: BarChart3Icon, disponible: true },
  { href: '/diario', etiqueta: 'Diario', icono: NotebookPenIcon, disponible: true },
  { href: '/ajustes', etiqueta: 'Ajustes', icono: SettingsIcon, disponible: true },
]

export function NavPrincipal() {
  const ruta = usePathname()

  return (
    <>
      <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 border-r px-3 py-6 md:block">
        <nav aria-label="Navegación principal" className="flex flex-col gap-1">
          {ENLACES.map((enlace) => {
            const activo = ruta.startsWith(enlace.href)

            if (!enlace.disponible) {
              return (
                <span
                  key={enlace.href}
                  aria-disabled="true"
                  className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground"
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
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  activo
                    ? 'bg-secondary text-secondary-foreground'
                    : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                )}
              >
                <enlace.icono className="size-4" aria-hidden="true" />
                {enlace.etiqueta}
              </Link>
            )
          })}
        </nav>
      </aside>
      <nav
        aria-label="Navegación principal móvil"
        className="fixed inset-x-0 bottom-0 z-40 flex gap-1 overflow-x-auto border-t bg-background/95 px-2 backdrop-blur md:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {ENLACES.map((enlace) => {
          const activo = ruta.startsWith(enlace.href)

          if (!enlace.disponible) {
            return (
              <span
                key={enlace.href}
                aria-disabled="true"
                className="flex min-w-16 shrink-0 grow basis-20 flex-col items-center gap-1 py-2 text-xs text-muted-foreground"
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
                'flex min-w-16 shrink-0 grow basis-20 flex-col items-center gap-1 py-2 text-xs font-medium transition-colors',
                activo ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <enlace.icono className="size-5" aria-hidden="true" />
              {enlace.etiqueta}
            </Link>
          )
        })}
      </nav>
    </>
  )
}
