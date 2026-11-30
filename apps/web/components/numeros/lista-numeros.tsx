'use client'

import {
  NUMEROS_NATIVOS,
  NUMEROS_SINO,
  SISTEMAS_NUMEROS,
  TOTAL_NUMEROS,
  TOTAL_PAGINAS_NUMEROS,
  rangoPaginaNumeros,
  type NumeroCoreano,
  type NumeroNativo,
  type SistemaNumeros,
} from '@lingua/config'
import { PestanasPildora } from '@lingua/ui/components/pestanas-pildora'
import { Revelar } from '@lingua/ui/components/revelar'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { parseAsInteger, parseAsStringLiteral, useQueryStates } from 'nuqs'

import { BloqueCantidades } from './bloque-cantidades'
import { BloqueContadores } from './bloque-contadores'
import { BloqueFechas } from './bloque-fechas'
import { BloqueHora } from './bloque-hora'
import { BloqueNumerosGrandes } from './bloque-numeros-grandes'
import { BloquePrecios } from './bloque-precios'
import { PaginacionNumeros } from './paginacion-numeros'
import { TarjetaNumero } from './tarjeta-numero'

const ITEMS_SISTEMA: { valor: SistemaNumeros; etiqueta: string }[] = [
  { valor: 'nativo', etiqueta: 'Nativos' },
  { valor: 'sino', etiqueta: 'Sino-coreanos' },
]

function esNativo(numero: NumeroCoreano): numero is NumeroNativo {
  return 'formaConContador' in numero
}

export function ListaNumeros() {
  const [estado, setEstado] = useQueryStates(
    {
      sistema: parseAsStringLiteral(SISTEMAS_NUMEROS).withDefault('nativo'),
      pagina: parseAsInteger.withDefault(1),
    },
    { shallow: false, scroll: false },
  )

  const numeros = estado.sistema === 'nativo' ? NUMEROS_NATIVOS : NUMEROS_SINO
  const pagina = Math.min(Math.max(estado.pagina, 1), TOTAL_PAGINAS_NUMEROS)
  const rango = rangoPaginaNumeros(pagina)
  const visibles = numeros.filter(
    (numero) => numero.valor >= rango.desde && numero.valor <= rango.hasta,
  )

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="explorador-numeros" className="flex flex-col gap-4">
        <Revelar>
          <TarjetaSuperficie className="flex flex-col gap-3 p-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                Dos sistemas
              </span>
              <h2
                id="explorador-numeros"
                className="font-display text-lg leading-snug font-semibold tracking-tight"
              >
                Los {TOTAL_NUMEROS} números
              </h2>
              <p className="text-sm text-muted-foreground">
                Los nativos se usan para contar y para las horas. Los sino-coreanos, para dinero,
                fechas, teléfonos y minutos. Elige un sistema y recorre las tarjetas con audio.
              </p>
            </div>
            <PestanasPildora<SistemaNumeros>
              items={ITEMS_SISTEMA}
              valor={estado.sistema}
              onCambio={(sistema) => void setEstado({ sistema, pagina: 1 })}
              etiquetaAccesible="Elegir sistema de numeración"
              className="w-full justify-center rounded-xl sm:w-auto sm:justify-start"
            />
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {rango.etiqueta} de {TOTAL_NUMEROS}. Página {pagina} de {TOTAL_PAGINAS_NUMEROS}.
            </p>
          </TarjetaSuperficie>
        </Revelar>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibles.map((numero, indice) => (
            <Revelar
              key={`${estado.sistema}-${numero.valor}`}
              retraso={indice * 0.03}
              className="h-full"
            >
              <TarjetaNumero
                numero={numero}
                detalle={esNativo(numero) ? numero.formaConContador : undefined}
              />
            </Revelar>
          ))}
        </div>

        <PaginacionNumeros
          pagina={pagina}
          totalPaginas={TOTAL_PAGINAS_NUMEROS}
          onCambio={(nuevaPagina) => void setEstado({ pagina: nuevaPagina })}
        />
      </section>

      <BloqueContadores />
      <BloqueCantidades />
      <BloqueHora />
      <BloqueFechas />
      <BloqueNumerosGrandes />
      <BloquePrecios />
    </div>
  )
}
