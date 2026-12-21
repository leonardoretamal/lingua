import type { NivelCEFR } from '@lingua/types'
import type { Metadata } from 'next'
import { z } from 'zod'

import { PaginaGramaticaUnificada } from '@/components/gramatica/pagina-gramatica-unificada'
import { VISTAS_GRAMATICA, type VistaGramatica } from '@/components/gramatica/vistas-gramatica'

export const metadata: Metadata = {
  title: 'Gramática',
}

const esquemaNivel = z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'])
const esquemaVista = z.enum(VISTAS_GRAMATICA)

interface PropsPaginaGramatica {
  searchParams: Promise<{ q?: string; nivel?: string; pagina?: string; vista?: string }>
}

export default async function PaginaGramatica({ searchParams }: PropsPaginaGramatica) {
  const parametros = await searchParams
  const busqueda = (parametros.q ?? '').trim().slice(0, 100)
  const nivelParseado = esquemaNivel.safeParse(parametros.nivel)
  const nivel: NivelCEFR | undefined = nivelParseado.success ? nivelParseado.data : undefined
  const paginaSolicitada = Number.parseInt(parametros.pagina ?? '1', 10)
  const pagina = Number.isFinite(paginaSolicitada)
    ? Math.min(Math.max(1, paginaSolicitada), 1000)
    : 1
  const vistaParseada = esquemaVista.safeParse(parametros.vista)
  const vista: VistaGramatica = vistaParseada.success ? vistaParseada.data : 'gramatica'

  return (
    <PaginaGramaticaUnificada vista={vista} busqueda={busqueda} nivel={nivel} pagina={pagina} />
  )
}
