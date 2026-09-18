import type { MapaCurso } from '@/lib/panel'
import { Card, CardDescription, CardHeader, CardTitle } from '@lingua/ui/components/card'

import { NodoLeccion } from './nodo-leccion'

interface PropsMapaCurso {
  mapa: MapaCurso
}

export function MapaRecorrido({ mapa }: PropsMapaCurso) {
  return (
    <div className="flex flex-col gap-8">
      {mapa.unidades.map((unidad) => (
        <section key={unidad.id} className="flex flex-col gap-3">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle>{unidad.titulo}</CardTitle>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {unidad.completadas} de {unidad.total}
                </span>
              </div>
              {unidad.descripcion ? <CardDescription>{unidad.descripcion}</CardDescription> : null}
            </CardHeader>
          </Card>
          <ol className="relative flex flex-col gap-3 pl-6">
            <span
              className="absolute bottom-6 left-[1.4rem] top-6 w-px bg-border"
              aria-hidden="true"
            />
            {unidad.lecciones.map((leccion) => (
              <li key={leccion.id} className="relative">
                <NodoLeccion leccion={leccion} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
