import { calcularNivel } from '@lingua/config'
import { Badge } from '@lingua/ui/components/badge'

import { obtenerUsuarioXp } from '@/lib/panel'

import { BarraProgreso } from './barra-progreso'

interface PropsNivelXp {
  usuarioId: string
}

export async function NivelXp({ usuarioId }: PropsNivelXp) {
  const resumen = await obtenerUsuarioXp(usuarioId)
  const nivel = calcularNivel(resumen.totalXp)

  return (
    <div className="flex items-center gap-2">
      <Badge variant="secondary">Nivel {nivel.nivel}</Badge>
      <div className="hidden w-28 flex-col gap-1 sm:flex">
        <BarraProgreso progreso={nivel.progreso} className="h-1.5" />
        <span className="text-xs text-muted-foreground">{resumen.totalXp} XP</span>
      </div>
    </div>
  )
}
