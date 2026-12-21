import type { NodoLeccion as NodoLeccionDatos } from '@/lib/panel'
import { esPuntajePerfecto, formatearPuntajePorcentaje } from '@/lib/puntaje-formato'
import { ETIQUETAS_INTENCION } from '@lingua/types'
import type { IntencionLeccion } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { cn } from '@lingua/ui/lib/utils'
import {
  CheckIcon,
  ChevronRightIcon,
  LockIcon,
  MessagesSquareIcon,
  PhoneIcon,
  PlayIcon,
  RotateCcwIcon,
  TrophyIcon,
} from 'lucide-react'
import Link from 'next/link'

interface PropsNodoLeccion {
  leccion: NodoLeccionDatos
}

export function NodoLeccion({ leccion }: PropsNodoLeccion) {
  const bloqueada = leccion.estado === 'bloqueada'
  const completada = leccion.estado === 'completada'
  const actual = leccion.estado === 'actual'
  const esPrueba = leccion.esPruebaNivel
  const esPruebaUnidad = leccion.esPruebaUnidad
  const esChat = leccion.esChat
  const esLlamada = leccion.esLlamada
  const porcentaje = formatearPuntajePorcentaje(leccion.puntaje)
  const esPerfecto = esPuntajePerfecto(leccion.puntaje)

  const circulo = (
    <span
      className={cn(
        'relative z-10 grid size-14 shrink-0 place-items-center rounded-full border-2 transition-transform duration-300 group-hover:scale-105',
        completada && 'border-success bg-success text-success-foreground shadow-flotante',
        actual &&
          !esPrueba &&
          'border-primary bg-primary text-primary-foreground ring-4 ring-primary/20',
        actual && esPrueba && 'border-gold bg-gold text-gold-foreground ring-4 ring-gold/25',
        bloqueada && 'border-dashed border-border bg-muted text-muted-foreground',
      )}
      aria-hidden="true"
    >
      {actual ? (
        <span
          className={cn(
            'animate-latido absolute inset-0 rounded-full',
            esPrueba ? 'bg-gold/40' : 'bg-primary/40',
          )}
        />
      ) : null}
      <span className="relative grid place-items-center">
        {completada ? (
          <CheckIcon className="size-6" />
        ) : bloqueada ? (
          <LockIcon className="size-5" />
        ) : esPrueba || esPruebaUnidad ? (
          <TrophyIcon className="size-6" />
        ) : esChat ? (
          <MessagesSquareIcon className="size-6" />
        ) : esLlamada ? (
          <PhoneIcon className="size-6" />
        ) : (
          <PlayIcon className="size-6" />
        )}
      </span>
    </span>
  )

  const etiqueta = (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="flex items-center gap-2">
        <span className={cn('truncate text-[0.95rem]', actual ? 'font-semibold' : 'font-medium')}>
          {leccion.titulo}
        </span>
        {esPrueba ? (
          <Badge variant="gold" className="shrink-0">
            Prueba
          </Badge>
        ) : null}
        {esPruebaUnidad ? (
          <Badge variant="periwinkle" className="shrink-0">
            Prueba de unidad
          </Badge>
        ) : null}
        {esChat && !esPrueba ? (
          <Badge variant="outline" className="shrink-0">
            Chat
          </Badge>
        ) : null}
        {esLlamada && !esPrueba ? (
          <Badge variant="outline" className="shrink-0">
            Llamada
          </Badge>
        ) : null}
        {!esPrueba && !esPruebaUnidad && !esChat && !esLlamada ? (
          <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
            {ETIQUETAS_INTENCION[leccion.intencion as IntencionLeccion] ?? leccion.intencion}
          </Badge>
        ) : null}
      </span>
      {completada ? (
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
          <span className="min-w-0 break-words">
            {`Completada${porcentaje && !esPerfecto ? ` · ${porcentaje}` : ''} · ${leccion.duracionMinutos} min`}
          </span>
          {porcentaje ? (
            esPerfecto ? (
              <Badge variant="outline" className="gap-1">
                <CheckIcon className="text-success" aria-hidden="true" />
                {porcentaje}
              </Badge>
            ) : (
              <Badge variant="outline" className="gap-1">
                <RotateCcwIcon aria-hidden="true" />
                Mejorar
              </Badge>
            )
          ) : null}
        </span>
      ) : (
        <span className="truncate text-xs text-muted-foreground">
          {actual
            ? esPrueba
              ? `Demuestra lo aprendido en el nivel · ${leccion.duracionMinutos} min`
              : esPruebaUnidad
                ? `Demuestra lo aprendido en la unidad · ${leccion.duracionMinutos} min`
                : `Continuar aquí · ${leccion.duracionMinutos} min`
            : `Se desbloquea al avanzar · ${leccion.duracionMinutos} min`}
        </span>
      )}
    </span>
  )

  if (bloqueada) {
    return (
      <div
        aria-disabled="true"
        className="flex items-center gap-3.5 rounded-3xl border border-dashed border-border bg-muted/30 p-3.5 opacity-70"
      >
        {circulo}
        {etiqueta}
      </div>
    )
  }

  if (completada) {
    return (
      <div className="group flex items-center gap-2 rounded-3xl border border-border/60 bg-card pr-3 shadow-flotante transition-all duration-300 hover:shadow-elevada">
        <Link
          href={`/lecciones/${leccion.slug}`}
          className="flex min-w-0 flex-1 items-center gap-3.5 p-3.5"
        >
          {circulo}
          {etiqueta}
        </Link>
        <Link
          href={`/lecciones/${leccion.slug}?revisar=1`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <RotateCcwIcon className="size-3.5" aria-hidden="true" />
          Revisar
        </Link>
      </div>
    )
  }

  return (
    <Link
      href={`/lecciones/${leccion.slug}`}
      className={cn(
        'group flex items-center gap-3.5 rounded-3xl border p-3.5 shadow-flotante transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada active:scale-[0.99]',
        actual
          ? esPrueba
            ? 'border-gold/50 bg-gold/10 hover:bg-gold/15'
            : 'border-primary/50 bg-primary/5 hover:bg-primary/10'
          : 'border-border/60 bg-card hover:bg-secondary/50',
      )}
    >
      {circulo}
      {etiqueta}
      {actual ? (
        <span
          className={cn(
            'hidden shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold sm:inline-flex',
            esPrueba ? 'bg-gold text-gold-foreground' : 'bg-primary text-primary-foreground',
          )}
        >
          {esPrueba || esPruebaUnidad ? 'Empezar' : 'Continuar'}
          <ChevronRightIcon className="size-3.5" aria-hidden="true" />
        </span>
      ) : null}
    </Link>
  )
}
