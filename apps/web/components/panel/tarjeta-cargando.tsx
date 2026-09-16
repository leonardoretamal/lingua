import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { EstadoCarga } from '@lingua/ui/components/estado-carga'

interface PropsTarjetaCargando {
  titulo: string
  descripcion?: string
}

export function TarjetaCargando({ titulo, descripcion }: PropsTarjetaCargando) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{titulo}</CardTitle>
        {descripcion ? <CardDescription>{descripcion}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        <EstadoCarga titulo="Cargando..." className="py-6" />
      </CardContent>
    </Card>
  )
}
