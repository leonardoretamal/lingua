'use client'

import {
  BarChart3Icon,
  BookOpenIcon,
  EllipsisIcon,
  HashIcon,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@lingua/ui/components/dropdown-menu'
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
  { href: '/numeros', etiqueta: 'Números', icono: HashIcon, disponible: true },
  { href: '/repasos', etiqueta: 'Repasos', icono: RotateCcwIcon, disponible: true },
  { href: '/audio', etiqueta: 'Audio', icono: HeadphonesIcon, disponible: true },
  { href: '/llamada', etiqueta: 'Llamada', icono: PhoneIcon, disponible: true },
  { href: '/gramatica', etiqueta: 'Gramática', icono: BookOpenIcon, disponible: true },
  { href: '/reto', etiqueta: 'Reto', icono: TrophyIcon, disponible: true },
  { href: '/estadisticas', etiqueta: 'Estadísticas', icono: BarChart3Icon, disponible: true },
  { href: '/diario', etiqueta: 'Diario', icono: NotebookPenIcon, disponible: true, visible: false },
  { href: '/ajustes', etiqueta: 'Ajustes', icono: SettingsIcon, disponible: true },
]

const DESTINOS_BARRA = ['/panel', '/repasos', '/audio', '/gramatica']

export function NavPrincipal() {
  const ruta = usePathname()
  const enlacesVisibles = ENLACES.filter((enlace) => enlace.visible !== false)
  const enlacesBarra = enlacesVisibles.filter(
    (enlace) => enlace.disponible && DESTINOS_BARRA.includes(enlace.href),
  )
  const enlacesMenu = enlacesVisibles.filter((enlace) => !DESTINOS_BARRA.includes(enlace.href))
  const menuActivo = enlacesMenu.some((enlace) => ruta.startsWith(enlace.href))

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
        <div className="grid grid-cols-5 items-center rounded-full border border-border bg-card p-1.5 shadow-elevada">
          {enlacesBarra.map((enlace) => {
            const activo = ruta.startsWith(enlace.href)

            return (
              <Link
                key={enlace.href}
                href={enlace.href}
                aria-current={activo ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[0.65rem] font-medium transition-colors',
                  activo ? 'bg-primary/12 text-primary' : 'text-muted-foreground',
                )}
              >
                <enlace.icono className="size-5" aria-hidden="true" />
                {enlace.etiqueta}
              </Link>
            )
          })}

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Más destinos"
              className={cn(
                'flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[0.65rem] font-medium transition-colors',
                menuActivo ? 'bg-primary/12 text-primary' : 'text-muted-foreground',
              )}
            >
              <EllipsisIcon className="size-5" aria-hidden="true" />
              Más
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="end" sideOffset={8} className="min-w-48">
              {enlacesMenu.map((enlace) => {
                const activo = ruta.startsWith(enlace.href)

                if (!enlace.disponible) {
                  return (
                    <DropdownMenuItem key={enlace.href} disabled>
                      <enlace.icono aria-hidden="true" />
                      {enlace.etiqueta}
                      <Badge variant="outline" className="ml-auto">
                        Pronto
                      </Badge>
                    </DropdownMenuItem>
                  )
                }

                return (
                  <DropdownMenuItem
                    key={enlace.href}
                    render={<Link href={enlace.href} aria-current={activo ? 'page' : undefined} />}
                    className={cn('min-h-11 gap-3 px-3', activo && 'bg-primary/12 text-primary')}
                  >
                    <enlace.icono aria-hidden="true" />
                    {enlace.etiqueta}
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </nav>
    </>
  )
}
