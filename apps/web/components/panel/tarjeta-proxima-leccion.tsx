import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { BookOpenIcon } from 'lucide-react'

import { obtenerProximaLeccion } from '@/lib/panel'

interface PropsTarjetaProximaLeccion {
  usuarioId: string
}

export async function TarjetaProximaLeccion({ usuarioId }: PropsTarjetaProximaLeccion) {
  const leccion = await obtenerProximaLeccion(usuarioId)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpenIcon className="size-4 text-chart-1" aria-hidden="true" />
          Próxima lección
        </CardTitle>
        <CardDescription>Tu siguiente paso</CardDescription>
      </CardHeader>
      <CardContent>
        {leccion ? (
          <div className="flex flex-col gap-3 py-2">
            <div className="flex flex-col gap-1">
              <p className="font-medium">{leccion.titulo}</p>
              <p className="text-sm text-muted-foreground">{leccion.unidadTitulo}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button disabled>Continuar</Button>
              <Badge variant="outline">Pronto</Badge>
            </div>
          </div>
        ) : (
          <EstadoVacio
            titulo="Aún no hay lecciones disponibles"
            descripcion="El contenido de coreano A1 llega pronto."
            icono={<BookOpenIcon aria-hidden="true" />}
            className="py-4"
          />
        )}
      </CardContent>
    </Card>
  )
}
