import { calcularNivel } from '@lingua/config'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { SparklesIcon } from 'lucide-react'

import { obtenerUsuarioXp } from '@/lib/panel'

interface PropsTarjetaXp {
  usuarioId: string
}

export async function TarjetaXp({ usuarioId }: PropsTarjetaXp) {
  const { totalXp } = await obtenerUsuarioXp(usuarioId)
  const nivel = calcularNivel(totalXp)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <SparklesIcon className="size-4 text-chart-3" aria-hidden="true" />
          Experiencia
        </CardTitle>
        <CardDescription>XP acumulado</CardDescription>
      </CardHeader>
      <CardContent>
        {totalXp > 0 ? (
          <div className="flex flex-col gap-1 py-2">
            <div className="flex items-end gap-2">
              <span className="text-3xl font-semibold">{totalXp}</span>
              <span className="pb-1 text-sm text-muted-foreground">XP</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {nivel.xpDelNivel > 0
                ? `Faltan ${nivel.xpDelNivel - nivel.xpEnNivel} XP para el nivel ${nivel.nivel + 1}`
                : `Nivel ${nivel.nivel}, el máximo alcanzado`}
            </p>
          </div>
        ) : (
          <EstadoVacio
            titulo="Todavía no has ganado XP"
            descripcion="Tu experiencia aparecerá aquí al practicar."
            icono={<SparklesIcon aria-hidden="true" />}
            className="py-4"
          />
        )}
      </CardContent>
    </Card>
  )
}
