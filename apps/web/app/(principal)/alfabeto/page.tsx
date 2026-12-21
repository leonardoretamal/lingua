import type { Metadata } from 'next'

import { PaginaGramaticaUnificada } from '@/components/gramatica/pagina-gramatica-unificada'

export const metadata: Metadata = {
  title: 'Alfabeto',
}

export default function PaginaAlfabeto() {
  return <PaginaGramaticaUnificada vista="alfabeto" />
}
