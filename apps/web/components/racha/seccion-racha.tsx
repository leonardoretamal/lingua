import { AnilloProgreso } from '@lingua/ui/components/anillo-progreso'
import { Badge } from '@lingua/ui/components/badge'
import { EstadoExito } from '@lingua/ui/components/estado-exito'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { CheckIcon, ClockIcon, FlameIcon, ShieldCheckIcon, SnowflakeIcon } from 'lucide-react'

import type { ResumenProteccionRacha } from '@/lib/proteccion-racha-esquemas'

import { ProtegerFinDeSemana } from './proteger-fin-de-semana'

interface PropsSeccionRacha {
  resumen: ResumenProteccionRacha
}

function textoRacha(racha: number): string {
  return racha === 1 ? '1 día' : `${racha} días`
}

function textoPuntos(puntos: number): string {
  return puntos === 1 ? '1 punto' : `${puntos} puntos`
}

export function SeccionRacha({ resumen }: PropsSeccionRacha) {
  const {
    racha,
    puntos,
    costoFinDeSemana,
    faltanPuntos,
    puedeCanjear,
    porcentajeAlCosto,
    congeladasAutomaticas,
    congeladasPorMes,
    misiones,
    proximaMision,
    proximoFinDeSemana,
  } = resumen
  const proximoProtegido = proximoFinDeSemana.protegido
  const mostrarAvisoDeCanje = puedeCanjear && !proximoProtegido
  const textoFaltante =
    faltanPuntos === 1
      ? 'Falta 1 punto para un fin de semana completo.'
      : `Faltan ${faltanPuntos} puntos para un fin de semana completo.`

  return (
    <section id="racha" aria-labelledby="titulo-racha" className="scroll-mt-6">
      <TarjetaSuperficie className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gold/20 text-gold-foreground dark:text-gold">
              <FlameIcon className="size-5" aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h2
                id="titulo-racha"
                className="font-display text-2xl leading-tight font-semibold tracking-tight"
              >
                Tu racha
              </h2>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Practica cada día para mantenerla. Con puntos de protección cubres un fin de semana
                completo sin consumir tus congeladas automáticas.
              </p>
            </div>
          </div>
          <Badge variant="gold" className="min-h-6 px-3 text-xs">
            Racha de {textoRacha(racha)}
          </Badge>
        </div>

        {mostrarAvisoDeCanje ? (
          <EstadoExito
            titulo="Ya puedes proteger el fin de semana"
            descripcion={`Tienes ${textoPuntos(puntos)} y el costo es ${textoPuntos(costoFinDeSemana)}. Puedes cubrir ${proximoFinDeSemana.etiqueta}.`}
            className="py-4"
          />
        ) : null}

        <div className="grid gap-5 md:grid-cols-3">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gold/20 text-gold-foreground dark:text-gold">
              <FlameIcon className="size-5" aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="font-display text-2xl leading-none font-semibold tracking-tight">
                {racha}
              </p>
              <p className="text-xs text-muted-foreground">
                {racha === 1 ? 'día de racha actual' : 'días de racha actual'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-periwinkle/15 text-periwinkle">
              <SnowflakeIcon className="size-5" aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="font-display text-2xl leading-none font-semibold tracking-tight">
                {congeladasAutomaticas} de {congeladasPorMes}
              </p>
              <p className="text-xs text-muted-foreground">
                congeladas automáticas disponibles este mes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <AnilloProgreso
              valor={porcentajeAlCosto}
              tamano={92}
              grosor={8}
              etiqueta="al costo"
              className="shrink-0"
            >
              <span className="font-display text-lg leading-none font-semibold">
                {puntos}/{costoFinDeSemana}
              </span>
            </AnilloProgreso>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-sm font-medium">{textoPuntos(puntos)} de protección</p>
              <p className="text-xs text-muted-foreground">
                {puedeCanjear ? 'Alcanzan para un fin de semana completo.' : textoFaltante}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="text-sm font-medium">Próximo fin de semana</p>
            <p className="text-sm text-muted-foreground first-letter:uppercase">
              {proximoFinDeSemana.etiqueta}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={
                  proximoProtegido
                    ? 'border-success/40 bg-success/10 text-foreground'
                    : 'text-foreground'
                }
              >
                {proximoProtegido ? (
                  <ShieldCheckIcon className="text-success" aria-hidden="true" />
                ) : (
                  <ClockIcon className="text-muted-foreground" aria-hidden="true" />
                )}
                {proximoProtegido ? 'Protegido' : 'Por proteger'}
              </Badge>
              <span className="text-xs text-muted-foreground">
                Costo: {textoPuntos(costoFinDeSemana)}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:items-end">
            <ProtegerFinDeSemana resumen={resumen} />
            <p className="text-xs text-muted-foreground">
              El canje cubre solo el próximo sábado y domingo.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-5">
          <div className="flex flex-col gap-1">
            <h3 className="font-display text-lg leading-snug font-semibold tracking-tight">
              Misiones de protección
            </h3>
            <p className="text-sm text-muted-foreground">
              {proximaMision
                ? `Próxima misión: ${proximaMision.nombre} (+${proximaMision.puntos} puntos).`
                : 'Completaste todas las misiones de este periodo.'}
            </p>
          </div>
          <ul className="flex flex-col divide-y divide-border">
            {misiones.map((mision) => (
              <li
                key={mision.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{mision.nombre}</span>
                    <Badge variant="secondary">
                      {mision.periodo === 'diaria' ? 'Diaria' : 'Semanal'}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={
                        mision.completada
                          ? 'border-success/40 bg-success/10 text-foreground'
                          : 'text-foreground'
                      }
                    >
                      {mision.completada ? (
                        <CheckIcon className="text-success" aria-hidden="true" />
                      ) : (
                        <ClockIcon className="text-muted-foreground" aria-hidden="true" />
                      )}
                      {mision.completada ? 'Completada' : 'Pendiente'}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{mision.descripcion}</p>
                </div>
                <span className="shrink-0 text-sm font-medium text-foreground">
                  +{mision.puntos} puntos
                </span>
              </li>
            ))}
          </ul>
        </div>
      </TarjetaSuperficie>
    </section>
  )
}
