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
    <div className="flex items-center gap-2 rounded-full border border-glass-border bg-glass/70 py-1 pr-3 pl-1.5 shadow-flotante backdrop-blur-md">
      <Badge variant="periwinkle" className="rounded-full">
        Nivel {nivel.nivel}
      </Badge>
      <div className="hidden w-24 flex-col gap-1 sm:flex">
        <BarraProgreso progreso={nivel.progreso} className="h-1.5 bg-secondary/70" />
        <span className="text-[0.7rem] leading-none text-muted-foreground">
          {resumen.totalXp} XP
        </span>
      </div>
    </div>
  )
}
