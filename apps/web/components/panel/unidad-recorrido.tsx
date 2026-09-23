import type { UnidadMapa } from '@/lib/panel'

import { NodoLeccion } from './nodo-leccion'

interface PropsUnidadRecorrido {
  unidad: UnidadMapa
}

export function UnidadRecorrido({ unidad }: PropsUnidadRecorrido) {
  const porcentaje = unidad.total > 0 ? unidad.completadas / unidad.total : 0

  return (
    <section className="flex flex-col gap-2">
      <div className="rounded-xl border bg-card p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">{unidad.titulo}</h3>
            {unidad.descripcion ? (
              <p className="mt-0.5 text-xs text-muted-foreground">{unidad.descripcion}</p>
            ) : null}
          </div>
          <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
            {unidad.completadas} de {unidad.total}
          </span>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${Math.round(porcentaje * 100)}%` }}
          />
        </div>
      </div>
      <ol className="relative flex flex-col gap-1.5">
        <span
          className="absolute bottom-7 left-[1.55rem] top-7 w-0.5 bg-border"
          aria-hidden="true"
        />
        {unidad.lecciones.map((leccion) => (
          <li key={leccion.id} className="relative">
            <NodoLeccion leccion={leccion} />
          </li>
        ))}
      </ol>
    </section>
  )
}
