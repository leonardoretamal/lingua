import type { Metadata } from 'next'

import { PaginaGramaticaUnificada } from '@/components/gramatica/pagina-gramatica-unificada'

export const metadata: Metadata = {
  title: 'Números',
}

export default function PaginaNumeros() {
  return <PaginaGramaticaUnificada vista="numeros" />
}
