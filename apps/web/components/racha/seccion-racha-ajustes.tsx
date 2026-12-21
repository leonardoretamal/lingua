import { PUNTOS_PROTECCION } from '@lingua/config'
import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { ShieldCheckIcon } from 'lucide-react'
import Link from 'next/link'

import type { ResumenProteccionRacha } from '@/lib/proteccion-racha-esquemas'

interface PropsSeccionRachaAjustes {
  resumen: ResumenProteccionRacha
}

function textoPuntos(puntos: number): string {
  return puntos === 1 ? '1 punto' : `${puntos} puntos`
}

export function SeccionRachaAjustes({ resumen }: PropsSeccionRachaAjustes) {
  const faltante =
    resumen.faltanPuntos === 1
      ? 'Te falta 1 punto para proteger un fin de semana completo.'
      : `Te faltan ${resumen.faltanPuntos} puntos para proteger un fin de semana completo.`

  return (
    <TarjetaSuperficie className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-periwinkle/15 text-periwinkle">
            <ShieldCheckIcon className="size-5" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="font-display text-lg leading-snug font-semibold tracking-tight">
              Protección de racha
            </h2>
            <p className="text-sm text-muted-foreground">
              Reglas, saldo de puntos y estado del próximo fin de semana.
            </p>
          </div>
        </div>
        <Badge variant="periwinkle" className="min-h-6 px-3 text-xs">
          {textoPuntos(resumen.puntos)}
        </Badge>
      </div>

      <div className="flex flex-col gap-1.5 text-sm">
        <p>
          <span className="font-medium">Saldo actual:</span> {textoPuntos(resumen.puntos)} de
          protección.{' '}
          {resumen.puedeCanjear
            ? `Alcanzan para un fin de semana completo (${resumen.costoFinDeSemana} puntos).`
            : faltante}
        </p>
        <p>
          <span className="font-medium">Próximo fin de semana:</span>{' '}
          {resumen.proximoFinDeSemana.etiqueta}. Estado:{' '}
          <span className="font-medium">
            {resumen.proximoFinDeSemana.protegido ? 'protegido' : 'por proteger'}
          </span>
          .
        </p>
      </div>

      <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted-foreground marker:text-muted-foreground">
        <li>
          Misiones diarias: una lección aprobada suma {PUNTOS_PROTECCION.leccion} puntos, un repaso
          con al menos {PUNTOS_PROTECCION.minEjerciciosRepaso} ejercicios y promedio{' '}
          {PUNTOS_PROTECCION.promedioMinimoRepaso} o más suma {PUNTOS_PROTECCION.repaso} puntos y
          cumplir tu meta diaria suma {PUNTOS_PROTECCION.metaDiaria} puntos.
        </li>
        <li>
          Misiones semanales: completar el reto semanal suma {PUNTOS_PROTECCION.reto} puntos y
          practicar al menos {PUNTOS_PROTECCION.diasConstanciaSemanal} días distintos suma{' '}
          {PUNTOS_PROTECCION.constanciaSemanal} puntos.
        </li>
        <li>
          Cada misión se verifica en el servidor y se otorga una vez por periodo. Los puntos se
          acumulan sin vencimiento.
        </li>
        <li>
          Proteger un fin de semana completo (sábado y domingo) cuesta{' '}
          {PUNTOS_PROTECCION.costoFinDeSemana} puntos. Los días protegidos mantienen tu racha sin
          consumir las {resumen.congeladasPorMes} congeladas automáticas mensuales, que siguen
          activas para huecos no protegidos.
        </li>
        <li>
          El canje se hace en Estadísticas y solo cubre el próximo fin de semana, según tu zona
          horaria ({resumen.zonaHoraria}).
        </li>
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-xs text-muted-foreground">
          Congeladas automáticas disponibles este mes: {resumen.congeladasAutomaticas} de{' '}
          {resumen.congeladasPorMes}.
        </p>
        <Button
          variant="outline"
          className="min-h-11 rounded-full"
          nativeButton={false}
          render={<Link href="/estadisticas#racha" />}
        >
          Ir a Tu racha
        </Button>
      </div>
    </TarjetaSuperficie>
  )
}
